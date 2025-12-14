import mongoose from "mongoose";

const localizedString = {
  en: { type: String, default: "" },
  ar: { type: String, default: "" },
};

const homeContentSchema = new mongoose.Schema({
  heroTexts: { en: [String], ar: [String] },
  heroSubtitle: localizedString,
  visionTitle: localizedString,
  visionText: localizedString,
  materialsTitle: localizedString,
  materials: [
    {
      name: localizedString,
    },
  ],
  processTitle: localizedString,
  processText: localizedString,
  features: [
    {
      title: localizedString,
      content: localizedString,
      icon: String,
    },
  ],
  whoWeAreTitle: localizedString,
  whoWeAreText: localizedString,
  quote: localizedString,
});


export default mongoose.model("HomeContent", homeContentSchema);


