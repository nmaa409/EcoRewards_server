import mongoose from 'mongoose';

// Schema for User Registration
const CustSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  full_name: { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, trim: true },
  pass: { type: String, required: true },

  phone: { type: String },
  location: { type: String },

  resetOTP: String,
  otpExpires: Date,

}, { timestamps: true }); // adds createdAt and updatedAt automatically

const CustModel = mongoose.model("CustInfo", CustSchema, "CustInfo");



export default CustModel;
