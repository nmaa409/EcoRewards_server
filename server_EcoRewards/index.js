import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv'; //for OTP
dotenv.config();
console.log('EMAIL_USER:', process.env.EMAIL_USER);
console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? ' Loaded' : ' Not loaded');

import dns from "dns";
import bodyParser from "body-parser";


import bcrypt from 'bcrypt'; //FOR encrypt
import nodemailer from 'nodemailer';
import CustInfoModel from '../server/models/CustInfoModel.js';
import Feedback from '../server/models/Feedback.js'
import Invoice from './models/Invoice.js';
import homeRoutes from "./routes/homeRoutes.js";








const app = express();
app.use(cors());
app.use(express.json());
app.use(bodyParser.json());



const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  ssl: true, 
})
  .then(() => console.log('✅ Connected to MongoDB Atlas successfully'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));





app.use("/api/home", homeRoutes);


// Register
// دالة تتحقق من وجود MX record
const checkEmailDomain = async (email) => {
  const domain = email.split("@")[1];
  try {
    const records = await dns.promises.resolveMx(domain);
    console.log("MX Records:", records);
    return records && records.length > 0;
  } catch (err) {
    console.error("MX check failed:", err);
    return false;
  }
};

// نقطة تسجيل المستخدم
app.post("/api/register", async (req, res) => {
  try {
    const { email, full_name, username, pass } = req.body;

    // ✅ تحقق من صيغة البريد الإلكتروني
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format." });
    }


    // ✅ تحقق من وجود المستخدم مسبقًا
    const existingEmail = await CustInfoModel.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ message: "Email already registered." });
    }

    const existingUsername = await CustInfoModel.findOne({ username });
    if (existingUsername) {
      return res.status(400).json({ message: "Username already taken." });
    }

    // تحقق من MX Record
    const mxValid = await checkEmailDomain(email);
    if (!mxValid) {
      return res.status(400).json({ message: "Email domain is not valid." });
    }

    // ✅ تشفير كلمة المرور وتخزين المستخدم
    const hashedPassword = await bcrypt.hash(pass, 10);
    const newUser = new CustInfoModel({email,full_name,username,pass: hashedPassword,});

    await newUser.save();
    res.status(201).json({
      success: true,message: "User registered successfully ✅",});
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ error: "Registration failed." });
  }
});












// login
app.post('/login', async (req, res) => {
  try {
    const { username, pass } = req.body;
    const user = await CustInfoModel.findOne({ username });

    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const match = await bcrypt.compare(pass, user.pass);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    res.json({ success: true, message: 'Login successful', user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
});






//send otp in emaill
app.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const user = await CustInfoModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Email not found' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); 

    user.resetOTP = otp;
    user.otpExpires = otpExpires;
    await user.save();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Password Reset OTP',
      text: `Your OTP code is: ${otp} (valid for 10 minutes)`
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: 'OTP sent to your email' });
  } catch (error) {
    console.error('Full error:', error); 
    res.status(500).json({ success: false, message: error.message, error });
  }
});



// ✅ التحقق من صحة OTP
app.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;

  try {
    const user = await CustInfoModel.findOne({ email });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Email not found' });
    }

    if (user.resetOTP !== otp) {
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    if (user.otpExpires < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP expired' });
    }

    res.json({ success: true, message: 'OTP verified successfully' });
  } catch (error) {
    console.error('OTP verification error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});





//  تغيير كلمة المرور من داخل الحساب resetpass
app.post('/reset-password-direct', async (req, res) => {
  const { email, newPassword } = req.body;

  try {
    const user = await CustInfoModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Email not found' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.pass = hashedPassword;

    await user.save();
    res.status(200).json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    console.error('Password reset error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});





// ✅ بيانات الأدمن الثابتة
const ADMIN_USERNAME = "Admin";
const ADMIN_PASSWORD = "123";

// ✅ تسجيل دخول الأدمن
app.post("/AdminLogin", (req, res) => {
  const { admin_user, admin_pass } = req.body;

  if (!admin_user || !admin_pass) {
    return res.status(400).json({
      message: "Both username and password are required",
    });
  }

  if (admin_user === ADMIN_USERNAME && admin_pass === ADMIN_PASSWORD) {
    return res.status(200).json({
      message: "Login successful",
      admin: {
        username: ADMIN_USERNAME,
        role: "Administrator",
      },
    });
  } else {
    return res.status(401).json({ message: "Invalid username or password" });
  }
});









//Feedback
app.post("/api/feedback", async (req, res) => {
  try {
    const { email, message, rating } = req.body;
    const newFeedback = new Feedback({ email, message, rating });
    await newFeedback.save();
    res.status(201).json({ message: "Feedback saved successfully!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to save feedback" });
  }
});

// جلب كل الفيدباكات
app.get("/api/feedback", async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching feedbacks" });
  }
});







app.post("/api/invoices", async (req, res) => {
  try {
    const { full_name, quantity, location, pickup, payment, type, description, due_date } = req.body;

    // 🧠 ابحث عن المستخدم في قاعدة البيانات
    const customer = await CustInfoModel.findOne({ full_name });
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    // أنشئ الفاتورة مع ربطها بالمستخدم
    const newInvoice = new Invoice({
      invoice_number: `INV-${Date.now()}`,
      status: "paid",
      due_date: due_date || new Date(),
      description: description || "Recycling materials",
      type: type || "Plastic",
      customer: customer._id, // ⬅️ هنا الربط الحقيقي
      payment,
      location: pickup === "dropoff" ? "Drop-off Point" : location,
      pickup,
      quantity,
    });

    await newInvoice.save();

    // 🪄 استخدم populate لجلب بيانات العميل مباشرة
    const populatedInvoice = await newInvoice.populate("customer", "full_name email");

    res.status(201).json({ message: "Invoice saved successfully", invoice: populatedInvoice });
  } catch (error) {
    console.error("Error saving invoice:", error.message);
    res.status(500).json({ message: "Failed to save invoice", error: error.message });
  }
});


// جلب الفاتورة في البروفايل 
app.get("/orders/:userId", async (req, res) => {
  try {
    const orders = await Invoice.find({ customer: req.params.userId }).populate("customer");
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});


app.put("/orders/update-status/:orderId", async (req, res) => {
  try {
    const { status } = req.body;

    const updated = await Invoice.findByIdAndUpdate(
      req.params.orderId,
      {
        status,
        trackingUpdatedAt: new Date()
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json({ success: true, order: updated });
  } catch (error) {
    res.status(500).json({ error: "Error updating order status" });
  }
});



// Update user data
// ✅ Get user by ID
app.get("/api/user/:id", async (req, res) => {
  try {
    const user = await CustInfoModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    console.error("Fetch user error:", err);
    res.status(500).json({ message: "Server error" });
  }
});





app.put("/api/user/:id", async (req, res) => {
  try {
    const updateData = {};

    // فقط أضف الحقول اللي فيها قيم فعلية
    if (req.body.username) updateData.username = req.body.username;
    if (req.body.email) updateData.email = req.body.email;
    if (req.body.pass) updateData.pass = req.body.pass;

    const user = await CustInfoModel.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(user);
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ message: "Server error" });
  }
});







// Create user (for first time)
app.post('/api/user', async (req, res) => {
  try {
    const newUser = new CustInfoModel(req.body);
    await newUser.save();
    res.json(newUser);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});






//AdminHome

// ✅ API: جلب كل المحتوى (للهوم العادية أو الأدمن)
app.get("/api/homeContent", async (req, res) => {
  try {
    const content = await HomeContent.find();
    res.json(content);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ✅ API: تحديث قسم معين (section + language)
app.put("/api/homeContent/update/:section/:lang", async (req, res) => {
  try {
    const { section, lang } = req.params;
    const { content } = req.body;

    const updated = await HomeContent.findOneAndUpdate(
      { section, language: lang },
      { content },
      { new: true, upsert: true } // ينشئ إذا لم يوجد
    );

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ✅ API: تحديث بوكس معين من صفحة الأدمن
app.put("/api/homeContent/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await HomeBox.findByIdAndUpdate(id, req.body);
    res.json({ message: "Updated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ✅ API: جلب كل البوكسات (للعرض في صفحة الأدمن)
app.get("/api/homeBoxes", async (req, res) => {
  try {
    const boxes = await HomeBox.find();
    res.json(boxes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});



 



// Your Chatbase Secret
const secret = process.env.CHATBOT_IDENTITY_SECRET;
 
// Example user
async function getSignedInUser() {
  return {
    id: "12345",
    email: "test@example.com",
  };
}
 
app.get("/token", async (req, res) => {
  try {
    const user = await getSignedInUser();
 
    const token = jwt.sign(
      {
        user_id: user.id,
        email: user.email,
      },
      secret,
      { expiresIn: "1h" }
    );
 
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: "Token error" });
  }
});




// ✅ تشغيل السيرفر
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

