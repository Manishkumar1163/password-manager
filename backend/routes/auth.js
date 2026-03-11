const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const nodemailer = require("nodemailer");
const db = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || "secretkey";
const SALT_ROUNDS = 12;

/* -----------------------------
   EMAIL CONFIG
----------------------------- */

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});


/* -----------------------------
   REGISTER
----------------------------- */

router.post(
'/register',
[
body('email').isEmail().normalizeEmail(),
body('masterPasswordHash').notEmpty(),
body('salt').notEmpty()
],
async (req,res)=>{

try{

const errors = validationResult(req);
if(!errors.isEmpty()){
return res.status(400).json({error:"Invalid input"});
}

const {email,masterPasswordHash,salt} = req.body;

const existing = await db.query(
'SELECT id FROM users WHERE email=$1',
[email]
);

if(existing.rows.length>0){
return res.status(409).json({error:"Email already registered"});
}

const passwordHash = await bcrypt.hash(masterPasswordHash,SALT_ROUNDS);

const verificationOTP =
Math.floor(100000 + Math.random()*900000).toString();

const result = await db.query(
`INSERT INTO users
(email,password_hash,salt,verification_otp,is_verified,created_at)
VALUES ($1,$2,$3,$4,false,NOW())
RETURNING id,email`,
[email,passwordHash,salt,verificationOTP]
);

const user = result.rows[0];

await db.query(
`INSERT INTO vaults (user_id,encrypted_data,last_modified)
VALUES ($1,'',NOW())`,
[user.id]
);

/* SEND OTP EMAIL */

await transporter.sendMail({
  from: process.env.EMAIL_USER,
  to: email,
  subject: "Password Manager Email Verification",
  text: `Your verification code is: ${verificationOTP}`
});

res.status(201).json({
message:"User registered successfully",
verificationRequired:true,
email:user.email
});

}catch(error){

console.error("Registration error:",error);
res.status(500).json({error:"Registration failed"});

}

}
);


/* -----------------------------
   VERIFY EMAIL
----------------------------- */

/* -----------------------------
   VERIFY EMAIL
----------------------------- */

router.post('/verify-email', async (req,res)=>{

try{

const { email } = req.body;
let { code } = req.body;

// remove spaces from code
code = String(code).replace(/\s/g,'');

const result = await db.query(
`SELECT verification_otp FROM users WHERE email=$1`,
[email]
);

if(result.rows.length===0){
return res.status(404).json({error:"User not found"});
}

const storedCode = result.rows[0].verification_otp;

console.log("DB OTP:", storedCode);
console.log("USER OTP:", code);

// compare codes
if(String(storedCode) !== String(code)){
return res.status(400).json({error:"Invalid verification code"});
}

await db.query(
`UPDATE users
SET is_verified=true, verification_otp=NULL
WHERE email=$1`,
[email]
);

res.json({message:"Email verified successfully"});

}catch(error){

console.error(error);
res.status(500).json({error:"Verification failed"});

}

});


/* -----------------------------
   RESEND CODE
----------------------------- */

router.post('/resend-code', async (req,res)=>{

try{

const {email} = req.body;

if(!email){
return res.status(400).json({
error:"Email required"
});
}

const user = await db.query(
`SELECT id FROM users WHERE email=$1`,
[email]
);

if(user.rows.length===0){
return res.status(404).json({
error:"User not found"
});
}

const otp = Math.floor(100000 + Math.random()*900000).toString();

await db.query(
`UPDATE users
SET verification_otp=$1
WHERE email=$2`,
[otp,email]
);

/* SEND OTP AGAIN */

await transporter.sendMail({
from:process.env.EMAIL_USER,
to:email,
subject:"Password Manager OTP",
text:`Your verification code is: ${otp}`
});

res.json({
message:"OTP resent successfully"
});

}catch(error){

console.error("Resend OTP error:",error);

res.status(500).json({
error:"Failed to resend OTP"
});

}

});


/* -----------------------------
   LOGIN
----------------------------- */

router.post(
'/login',
[
body('email').isEmail().normalizeEmail(),
body('masterPasswordHash').notEmpty()
],
async(req,res)=>{

try{

const {email,masterPasswordHash}=req.body;

const result = await db.query(
`SELECT id,email,password_hash,salt,is_verified
FROM users WHERE email=$1`,
[email]
);

if(result.rows.length===0){
return res.status(401).json({error:"Invalid credentials"});
}

const user=result.rows[0];

if(!user.is_verified){
return res.status(403).json({
error:"Email not verified"
});
}

const valid = await bcrypt.compare(
masterPasswordHash,
user.password_hash
);

if(!valid){
return res.status(401).json({
error:"Invalid credentials"
});
}

const token = jwt.sign(
{userId:user.id,email:user.email},
JWT_SECRET,
{expiresIn:'24h'}
);

res.json({
message:"Login successful",
token,
salt:user.salt
});

}catch(error){

console.error(error);
res.status(500).json({error:"Login failed"});

}

}
);


/* -----------------------------
   VERIFY TOKEN
----------------------------- */

router.post('/verify',(req,res)=>{

const authHeader=req.headers.authorization;
const token=authHeader?.split(' ')[1];

if(!token){
return res.status(401).json({valid:false});
}

jwt.verify(token,JWT_SECRET,(err,user)=>{

if(err){
return res.status(401).json({valid:false});
}

res.json({valid:true,user});

});

});

module.exports = router;