import { db } from "./firebase-config.js";

import {
doc,
getDoc,
setDoc
}
from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

let currentStudent = null;

document
.getElementById("searchBtn")
.addEventListener("click", searchStudent);

document
.getElementById("saveGradesBtn")
.addEventListener("click", saveGrades);

async function searchStudent() {

const studentId =
document.getElementById("studentId")
.value
.trim();

if(!studentId){
alert("Enter Student ID");
return;
}

const gradeRef =
doc(db,"grades",studentId);

const gradeSnap =
await getDoc(gradeRef);

const userRef =
doc(db,"studentIds",studentId);

document
.getElementById("gradesForm")
.classList.remove("hidden");

if(gradeSnap.exists()){

const data = gradeSnap.data();

document.getElementById("studentName").innerText =
data.studentName;

document.getElementById("computerBasic").value =
data.computerBasic || "";

document.getElementById("frontend").value =
data.frontend || "";

document.getElementById("network").value =
data.network || "";

document.getElementById("ccna").value =
data.ccna || "";

document.getElementById("analysis").value =
data.analysis || "";

currentStudent = studentId;

}else{

document.getElementById("studentName").innerText =
`Student ${studentId}`;

document.getElementById("computerBasic").value="";
document.getElementById("frontend").value="";
document.getElementById("network").value="";
document.getElementById("ccna").value="";
document.getElementById("analysis").value="";

currentStudent = studentId;

}

}

async function saveGrades(){

if(!currentStudent){
return;
}

await setDoc(
doc(db,"grades",currentStudent),
{
studentId: currentStudent,

studentName:
document.getElementById("studentName")
.innerText,

computerBasic:
Number(document.getElementById("computerBasic").value),

frontend:
Number(document.getElementById("frontend").value),

network:
Number(document.getElementById("network").value),

ccna:
Number(document.getElementById("ccna").value),

analysis:
Number(document.getElementById("analysis").value)

},
{merge:true}
);

alert("Grades Saved");

}

function logout(){

localStorage.clear();

window.location.href =
"index.html";

}

window.logout = logout;