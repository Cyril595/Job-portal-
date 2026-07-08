import express from 'express'
import { isAuth } from '../middleware/auth.js';
import { addSkillToUser, applyForJob, deleteSkillFromUser, getAllAplications, getUserProfile, myprofile, updateProfilePic, updateResume, updateUserProfile } from '../controllers/user.js';
import uploadFile from '../middleware/multer.js';
const router=express.Router();
router.get("/me",isAuth,myprofile)
router.get("/:userid",getUserProfile)
router.put("/update/profile",isAuth,updateUserProfile)
router.put("/update/pic",isAuth,uploadFile,updateProfilePic)
router.put("/update/resume",isAuth,uploadFile,updateResume)
router.post("/skill/add",isAuth,addSkillToUser)
router.delete("/skill/delete",isAuth,deleteSkillFromUser)
router.post("/apply",isAuth,applyForJob)
router.get("/application/all",isAuth,getAllAplications)
export default router;  