import mongoose from "mongoose";

const FeedbackSchema = new mongoose.Schema({
  email: { type: String, required: true },
  message: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5 }
},
  {
    timestamps: true, 
  }
);

const Feedback = mongoose.model("Feedback", FeedbackSchema);
export default Feedback;






