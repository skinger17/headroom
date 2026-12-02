// Unit tests for the three-way merge used by team sharing.
// Run: node tests/merge.test.js
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "Headroom.html"), "utf8");
const start = src.indexOf("function merge3("), end = src.indexOf("const SYNC=");
if (start < 0 || end < 0) throw new Error("merge3 not found in Headroom.html");
const merge3 = new Function(
  'const BADK=new Set(["__proto__","constructor","prototype"]);const J=x=>JSON.stringify(x);' +
  'const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);const idArr=a=>a.length===0||a.every(x=>isObj(x)&&"id" in x);' +
  src.slice(start, end) + ";return merge3;")();
const base = {teams:[{id:"t1",name:"Payments",team:[{id:"a",name:"Ana"},{id:"b",name:"Bob"}],
  sprints:[{id:"s1",att:{a:{"2026-12-02":"P"}},approvals:{},stories:[{id:"X1",points:3}]}]}],
  settings:{focusHours:6,holidays:[{date:"2027-01-26",name:"R"}]}};
const c = o => JSON.parse(JSON.stringify(o));
let pass = 0, fail = 0;
const t = (name, ok) => { if (ok) pass++; else { fail++; console.log("FAIL", name); } };
let A, B, m;
A=c(base);B=c(base);A.teams[0].sprints[0].att.b={"2026-12-02":"S"};B.teams[0].sprints[0].approvals.X1={status:"approved"};
m=merge3(base,A,B);t("edits by two people both kept",m.teams[0].sprints[0].att.b["2026-12-02"]==="S"&&m.teams[0].sprints[0].approvals.X1.status==="approved");
A=c(base);delete A.teams[0].sprints[0].att.a["2026-12-02"];m=merge3(base,A,c(base));t("a cleared cell stays cleared",!m.teams[0].sprints[0].att.a["2026-12-02"]);
m=merge3(base,c(base),A);t("a cleared cell from the file is applied",!m.teams[0].sprints[0].att.a["2026-12-02"]);
A=c(base);B=c(base);A.teams[0].team.push({id:"c",name:"Cy"});B.teams[0].team.push({id:"d",name:"Di"});m=merge3(base,A,B);t("two new people",m.teams[0].team.length===4);
A=c(base);B=c(base);A.teams[0].team=A.teams[0].team.filter(x=>x.id!=="b");B.teams[0].team[0].name="Ana R";m=merge3(base,A,B);t("delete and rename",m.teams[0].team.length===1&&m.teams[0].team[0].name==="Ana R");
B=c(base);B.teams.push({id:"t2",name:"Platform",team:[],sprints:[]});m=merge3(base,c(base),B);t("new team arrives",m.teams.length===2);
A=c(base);B=c(base);A.settings.focusHours=5;B.settings.focusHours=7;m=merge3(base,A,B);t("same field: the person saving wins",m.settings.focusHours===5);
B=c(base);B.settings.holidays.push({date:"2027-08-15",name:"I"});m=merge3(base,c(base),B);t("holiday list from the file",m.settings.holidays.length===2);
A=c(base);B=c(base);A.teams[0].sprints[0].approvals.X1={status:"rejected"};B.teams[0].sprints[0].stories=[{id:"X1",points:5},{id:"X2",points:2}];m=merge3(base,A,B);
t("new paste and an approval at once",m.teams[0].sprints[0].stories.length===2&&m.teams[0].sprints[0].stories[0].points===5&&m.teams[0].sprints[0].approvals.X1.status==="rejected");
B=JSON.parse('{"teams":[],"settings":{},"__proto__":{"polluted":true}}');m=merge3({teams:[],settings:{}},{teams:[],settings:{}},B);t("__proto__ key ignored",({}).polluted===undefined&&!Object.prototype.hasOwnProperty.call(m,"polluted"));
A=c(base);B=c(base);A.teams[0].ignore=["X"];B.teams[0].ignore=["Y"];m=merge3(base,A,B);t("ignore lists from two people are combined",m.teams[0].ignore.length===2);
A=c(base);B=c(base);A.deleted={x:"2026-12-01T00:00:00Z"};B.deleted={y:"2026-12-02T00:00:00Z"};m=merge3(base,A,B);t("deletes from two people are both remembered",m.deleted.x&&m.deleted.y);
console.log(`merge: ${pass} passed, ${fail} failed`);process.exit(fail?1:0);
