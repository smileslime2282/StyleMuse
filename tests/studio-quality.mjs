import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const load=async path=>import("data:text/javascript;base64,"+Buffer.from(ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString("base64"));
const {validatedHairPlan}=await load("app/lib/analysis-result.ts");
const {jpegDimensions}=await load("app/lib/jpeg.ts");
const {smoothAnchor}=await load("app/lib/mirror-motion.ts");
test("analysis rejects missing, empty, oversized and invalid results",()=>{const p={hairstyle:"Textured crop",summary:"A short textured look",why:"Fits styling time",steps:["Prepare","Style"],tools:["Comb"],salon_request:"Short textured crop"};assert.deepEqual(validatedHairPlan(p),p);assert.equal(validatedHairPlan({...p,steps:[]}),null);assert.equal(validatedHairPlan({...p,summary:" "}),null);assert.equal(validatedHairPlan({...p,hairstyle:"x".repeat(301)}),null);assert.equal(validatedHairPlan({...p,tools:[{}]}),null);});
test("JPEG structural and dimension guard",()=>{const b=Buffer.from([255,216,255,192,0,11,8,0,40,0,32,1,1,17,0,255,217]);assert.deepEqual(jpegDimensions(b),{width:32,height:40});assert.equal(jpegDimensions(Buffer.from([255,216,255,217])),null);const big=Buffer.from(b);big[7]=255;assert.equal(jpegDimensions(big),null);});
test("pose smoothing responds to motion, reduces jitter and resets after interruption",()=>{const p={x:100,y:100,width:80,height:120,roll:3.13,yaw:0,pitch:0},n={...p,x:102,roll:-3.13};const a=smoothAnchor(p,n,42);assert.ok(a.x>100&&a.x<102);assert.ok(Math.abs(a.roll-3.13)<.1);assert.deepEqual(smoothAnchor(p,n,500),n);assert.ok(smoothAnchor(p,{...n,x:130},42).x>120);});

const {photoWarnings}=await load("app/lib/photo-client.ts");
test("local photo advice is advisory and handles size and extreme exposure",()=>{const pixels=v=>Array.from({length:16},()=>[v,v,v,255]).flat();assert.equal(photoWarnings(100,200,pixels(128)).length,1);assert.equal(photoWarnings(800,800,pixels(0))[0],"This photo appears dark. Try even lighting.");assert.equal(photoWarnings(800,800,pixels(255))[0],"This photo appears overexposed. Try softer lighting.");assert.deepEqual(photoWarnings(800,800,pixels(128)),[]);});

const {validatedChatRequest}=await load("app/lib/chat-request.ts");
test("chat validates opt-in context and refuses invalid or oversized messages",()=>{const v={messages:[{role:"user",content:"Style tips?"}],language:"sr"};assert.equal(validatedChatRequest(v).context,null);assert.deepEqual(validatedChatRequest({...v,context:{hairstyle:"Soft waves",summary:"Simple style"}}).context,{hairstyle:"Soft waves",summary:"Simple style"});assert.equal(validatedChatRequest({...v,context:{hairstyle:"Soft waves",summary:"x",photo:"data:image/jpeg;base64,x"}}),null);assert.equal(validatedChatRequest({...v,messages:[{role:"assistant",content:"hi"}]}),null);assert.equal(validatedChatRequest({...v,messages:Array(13).fill(v.messages[0])}),null);assert.equal(validatedChatRequest({...v,messages:[{role:"user",content:" " }]}),null);assert.equal(validatedChatRequest({...v,language:"bad"}),null);});

const {aiBudget}=await load("app/lib/budget.ts");const {isOwner}=await load("app/lib/owner-access.ts");
test("budget controls fail closed, never raise daily ceilings and respect pause",()=>{assert.equal(aiBudget({}).image.daily,20);assert.deepEqual(aiBudget({STYLEMUSE_DAILY_IMAGE_LIMIT:"5",STYLEMUSE_MONTHLY_IMAGE_LIMIT:"6"}).image,{daily:5,monthly:6});assert.equal(aiBudget({STYLEMUSE_DAILY_IMAGE_LIMIT:"500"}).image.daily,20);assert.equal(aiBudget({STYLEMUSE_DAILY_IMAGE_LIMIT:"bad"}).image.daily,0);assert.equal(aiBudget({STYLEMUSE_AI_PAUSED:"true"}).analysis.daily,0);});
test("owner access requires explicit enabled switch and exact immutable account UUID",()=>{const id="00000000-0000-4000-8000-000000000002";assert.equal(isOwner(id,{}),false);assert.equal(isOwner(id,{STYLEMUSE_ADMIN_ENABLED:"true",STYLEMUSE_ADMIN_USER_ID:id}),true);assert.equal(isOwner("other",{STYLEMUSE_ADMIN_ENABLED:"true",STYLEMUSE_ADMIN_USER_ID:id}),false);});
