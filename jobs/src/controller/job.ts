import { TryCatch } from "../utils/TryCatch.js";
import { AuthenticatedRequest } from "../middleware/auth.js";
import ErrorHandler from "../utils/errorHandler.js";
import { sql } from "../utils/db.js";
import getBuffer from "../utils/buffer.js";
import axios from "axios";

export const createCompany = TryCatch(async (req: AuthenticatedRequest, res, next) => {
    const user = req.user;
    if (!user) {
        throw new ErrorHandler(401, "Authentication required");
    }
    if (user.role !== "recruiter") {
        throw new ErrorHandler(403, "forbidden: only recruiter can create a company");
    }

    const { name, description, website } = req.body;
    if (!name || !description || !website) {
        throw new ErrorHandler(400, "All the fields required");
    }

    const existingCompanies = await sql`
      SELECT company_id FROM companies WHERE name=${name}`;
    if (existingCompanies.length > 0) {
        throw new ErrorHandler(409, "company with this name already exists");
    }

    const file = req.file;
    if (!file) {
        throw new ErrorHandler(400, "Company logo file is required");
    }

    const fileBuffer = getBuffer(file);
    if (!fileBuffer || !fileBuffer.content) {
        throw new ErrorHandler(500, "failed to create file buffer");
    }

    const { data } = await axios.post(`${process.env.UPLOAD_SERVICE}/api/utensils/upload`, {
        buffer: fileBuffer.content,
    });

    if (!data?.url || !data?.public_id) {
        throw new ErrorHandler(500, "failed to upload company logo");
    }

    const [newCompany] = await sql`
      INSERT INTO companies (name, description, website, logo, logo_public_id, recruiter_id)
      VALUES (${name}, ${description}, ${website}, ${data.url}, ${data.public_id}, ${user.user_id})
      RETURNING *`;

    res.json({
        message: "company created successfully",
        company: newCompany,
    });
});

export const deleteCompany=TryCatch(async(req:AuthenticatedRequest,res,next)=>{
    const user=req.user;
    const {companyId}=req.params;
    const[company]=await sql`SELECT logo_public_id FROM
    companies WHERE company_id =${companyId} AND recruiter_id=${user?.user_id}`;
    if(!company){
        throw new ErrorHandler(404,"Company not found or u r not authrized to delete it")
    }
    await sql `DELETE FROM companies WHERE company_id=${companyId}`;
     res.json({
        message:"company and all associated jobs have been deleted"
     })
})

export const createJob=TryCatch(async(req:AuthenticatedRequest,res,next)=>{
    const user=req.user;
      if (!user) {
        throw new ErrorHandler(401, "Authentication required");
    }
    if (user.role !== "recruiter") {
        throw new ErrorHandler(403, "forbidden: only recruiter can create a company");
    }
    const{title,description,salary,location,role,job_type,work_location,company_id,openings}
    =req.body;
    if (!title || !description || !salary || !location ||!role ||!openings) {
        throw new ErrorHandler(400, "All the fields required");
    }
        const [company]=await sql`SELECT company_id FROM companies WHERE company_id= ${company_id} AND recruiter_id=${user.user_id}`;
        if(!company){
            throw new ErrorHandler(404,"company not found")
        }

        const[newJob]= await sql` INSERT INTO jobs(title,description,salary,location,role,job_type,work_location,company_id,posted_by_recruiter_id,openings)
        VALUES (${title},${description},${salary},${location},${role},${job_type},${work_location},${company_id},${user.user_id},${openings} ) RETURNING *`
         res.json({
            message:"Job posted succesfully",
            job:newJob
         })
})

export const updateJob = TryCatch(async (req: AuthenticatedRequest, res, next) => {
    const user = req.user;
    const { title, description, salary, location, role, job_type, work_location, company_id, openings, is_active }
        = req.body;

    const [existingJob] = await sql`SELECT posted_by_recruiter_id FROM jobs WHERE job_id = ${req.params.jobId}`;

    if (!existingJob) {
        throw new ErrorHandler(404, "Job not found");
    }
    if (existingJob.posted_by_recruiter_id !== user?.user_id) {
        throw new ErrorHandler(403, "You are not allowed");
    }

    const [updatedJob] = await sql`
        UPDATE jobs
        SET title = ${title},
            description = ${description},
            salary = ${salary},
            location = ${location},
            role = ${role},
            job_type = ${job_type},
            work_location = ${work_location},
            company_id = ${company_id},
            openings = ${openings},
            is_active = ${is_active}
        WHERE job_id = ${req.params.jobId}
        RETURNING *
    `;

    res.json({
        message: "Job updated successfully",
        job: updatedJob
    });
});


export const getAllCompany=TryCatch(async(req:AuthenticatedRequest,res,next)=>{
    const companies=await sql`SELECT * FROM companies WHERE recruiter_id=${req.user?.user_id}`
    res.json(companies)
})

export const getCompanyDetails=TryCatch(async(req:AuthenticatedRequest,res,next)=>{
    const{id}=req.params;
    if(!id){
      throw new ErrorHandler(400,"Company id is required")  
    }
    const[companyData]=await sql `SELECT c.*,COALESCE (
    (
     SELECT json_agg(j.*) FROM jobs j WHERE j.company_id=c.company_id
    ),
    '[]'::json
    ) AS jobs
     FROM companies c WHERE c.company_id=${id} GROUP BY c.company_id`;
     if(!companyData){
        throw new ErrorHandler(404,"Company not found")
     }
     res.json(companyData)
})


export const getAllActiveJobs=TryCatch(async(req,res,next)=>{
    const{title,location}=req.query as {
        title?:string;
        location?:string;
    };
    let queryString=`SELECT j.job_id,j.title,j.description,j.salary,j.location,
 j.job_type,j.role,j.work_location,j.created_at,c.name AS company_name,c.logo AS company_logo,c.company_id AS company_id FROM jobs j
 JOIN companies c ON j.company_id=c.company_id WHERE j.is_active=true `;
     const values=[]
     let paramIndex=1;
     if(title){
        queryString+= `AND j.title ILIKE ${paramIndex}`
        values.push(`%${title}%`)
        paramIndex++;
     }
     if(location){
        queryString+= `AND j.location ILIKE ${paramIndex}`
        values.push(`%${location}%`)
        paramIndex++;
     }
     queryString+=`ORDER BY j.created_at DESC`;
     const jobs= (await sql.query(queryString,values)) as any[]
     res.json(jobs);
})

export const getSingleJob=TryCatch(async(req,res,next)=>{
    const [job]= await sql `SELECT * FROM jobs WHERE job_id=
    ${req.params.jobId}`;

    res.json(job)
})


export const getAllAplicationsForJob=TryCatch(async(req:AuthenticatedRequest,res,next)=>{
 const user=req.user;
      if (!user) {
        throw new ErrorHandler(401, "Authentication required");
    }
    if (user.role !== "recruiter") {
        throw new ErrorHandler(403, "forbidden: only recruiter can access this route");
    }
    const{jobId}=req.params;
    const[job]=await sql` SELECT posted_by_recruiter_id FROM jobs WHERE job_id=${jobId}`;
    if(!job){
        throw new ErrorHandler(404,"job not found")
    }
    if(job.posted_by_recruiter_id!==user.user_id){
        throw new ErrorHandler(403,"Forbidden u r not allowed")
    }
    const applications=await sql`SELECT * FROM applications WHERE job_id =${jobId} ORDER BY subscribed DESC,applied_at ASC`;
    res.json(applications)
})