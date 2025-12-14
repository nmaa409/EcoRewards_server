import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema({
  invoice_number: { type: String, required: true, unique: true },
  status: {type: String,
  enum: ["Received", "Processing", "OnTheWay", "Completed"],
  default: "Received",},

trackingUpdatedAt: {type: Date,default: Date.now},

  due_date: { type: Date, required: true },
  description: { type: String },
  type: { type: String },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "CustInfo" }, // ⬅️ ربط العميل
  payment: { type: String, enum: ["cash", "donation"], required: true },
  card_number: { type: String},
  location: { type: String },
  pickup: { type: String, enum: ["home", "dropoff"], required: true },
  quantity: { type: String, required: true },
  
});

invoiceSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    this.trackingUpdatedAt = new Date();
  }
  next();
});


export default mongoose.model("Invoice", invoiceSchema);
