const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
    songtitle:{
        type:String,
        required:true,
        trim:true
    },
    slug:{
        type:String,
        required:true,
        trim:true,
        unique:true,
        index:true,
        lowercase:true,

    },
    language:{
        type:String,
       required:true,
       index:true,
       enum:["telugu","tamil","hindi","kannada","malayalam","english"]

    },
    moviename:{
        type:String,
        trim:true,
        index:true,
    },
    singers:{type:[String], required:true},
    lyricist:{type:[String], required:true},
    musicdirector:{type:[String], required:true},
    composer:{type:[String], required:true},


    releasedyear:{
        type:Number,
        index:true

    },
   
    label:{type:String,trim:true},
    genre:{
        type:String,
        trim: true,
        index: true},
    musicstyle:{type:String,trim: true},
    lyrics: {
        type: Map,
        of: String,
        required: true
    },

image: {
    url: {
        type: String,
        required: true
    },
    filename: {
        type: String,
        default: ""      // ✅ SAFE FIX 😌
    },
    alt: {
        type: String,
        required: true,
        trim: true
    }
},
    views: {
  type: Number,
  default: 0,
  index: true
}
,
    
   seotitle:{type:String, 
    trim:true},

   seodescription:{
    type:String,
    trim:true,

   },
   seourl:{type:String, trim:true},

   songvideourl:String,


},{ timestamps: true }

);

songSchema.index(
  {
    songtitle: "text",
    moviename: "text",
    singers: "text"
  },
  {
    default_language: "none",
    language_override: "none"   // 🔥🔥🔥 THE MAGIC FIX
  }
);




 module.exports=mongoose.model("Song",songSchema)