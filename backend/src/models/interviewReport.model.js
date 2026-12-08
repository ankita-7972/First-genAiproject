const mongoose = require("mongoose")


/**
 * Job Description Schema :String
 * Resume text :String
 * self Description:String
 * 
 * technical questions:Number
 *                [{
 *                 question:"",
 *                 intension:"",
 *                 answer:"",
 * 
 *                  }]
 * behavirol questions:
 *    [{
 *                 question:"",
 *                 intension:"",
 *                 answer:"",
 * 
 *                  }]
 * Skill gaps:[{
 *              skill:"",
 *               saverity:{
 *               type:String,
 *               enum:["low","medium,"high"]
 *                  
 *  }
 * 
 * }]
 * Praperation Plan:[{
 *                day:Number,
 *                focus:String,
 *                task:[String]
 * }]
 */

const technicalQuestionSchema = new mongoose.Schema({
    question:{
        type:String,
        required:[true,"technical question is required"]
    },
    intention:{
        type:String,
        required:[true,"Intention is required"]
    },
    answer:{
        type:String,
        required:[true,"Answer is required"]
    }

},{
    _id:false
})


const behavioralQuestionSchema  = new mongoose.Schema({
    question:{
        type:String,
        required:[true,"technical question is required"]
    },
    intention:{
        type:String,
        required:[true,"Intention is required"]
    },
    answer:{
        type:String,
        required:[true,"Answer is required"]
    }

},{
    _id:false
})

const skillGapSchema = new mongoose.Schema({
    skill:{
        type:String,
        required:[true,"Skill is required"]
    },
    severity :{
        type:String,
        enum:["low","medium","high"],
        required:[true,"severity is required"]

    }
},{
    _id:false
})

const preparationPlanSchema = new mongoose.Schema({
    day:{
        type:Number,
        required:[true,"day is required"]
    },
    focus:{
        type:String,
        required:[true,"focus is required"]
    },
    tasks:[{
        type:String,
        required:[true,"task is required"]
    }]
})
const interviewReportSchema = new mongoose.Schema({
    jobDescription:{
        type:String,
        required: [true,"Job description is required"]
    },
    resume:{
        type :String
    },
    selfDescription:{
        type:String
    },
    matchScore:{
        type:Number,
        min:0,
        max:100
    },

     
     technicalQuestions: [technicalQuestionSchema],
     behavioralQuestions: [behavioralQuestionSchema],
     skillGaps: [skillGapSchema],
     preparationPlan: [preparationPlanSchema],
      
    user:{
        type :mongoose.Schema.Types.ObjectId,
        ref :"users"
    },
    title:{
        type: String,
        required : [true,"Job title is required."]
    }
},{
    timestamps:true
})

const interviewReportModel = mongoose.model("InterviewReport", interviewReportSchema);

module.exports = interviewReportModel;  