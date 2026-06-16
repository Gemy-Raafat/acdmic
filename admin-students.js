import { auth, db }
from "./firebase-config.js";

import {
signOut
}
from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

import {
collection,
getDocs,
doc,
deleteDoc,
updateDoc
}
from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const studentsTable =
document.getElementById("studentsTable");

const studentsCount =
document.getElementById("studentsCount");

const searchInput =
document.getElementById("searchInput");

const searchBtn =
document.getElementById("searchBtn");

const logoutBtn =
document.getElementById("logoutBtn");

let allStudents = [];

logoutBtn.addEventListener(
"click",
async ()=>{

await signOut(auth);

window.location.href =
"index.html";

});

searchBtn.addEventListener(
"click",
searchStudents
);

loadStudents();

async function loadStudents(){

const snap =
await getDocs(
collection(db,"users")
);

allStudents =
snap.docs.map(doc=>({

id: doc.id,

...doc.data()

}));

const students =
allStudents.filter(
u=>u.role==="student"
);

studentsCount.innerText =
students.length;

renderStudents(students);

}

function renderStudents(students){

if(students.length===0){

studentsTable.innerHTML=
`
<div class="warning-msg">
No Students Found
</div>
`;

return;

}

studentsTable.innerHTML =
students.map(student=>`

<div class="item">

<h3>
${student.name || "Student"}
</h3>

<p>

<strong>ID:</strong>

${student.studentId || "-"}

</p>

<p>

<strong>Email:</strong>

${student.email || "-"}

</p>

<p>

<strong>Phone:</strong>

${student.phone || "-"}

</p>

<div class="small-actions">

<button
class="btn-blue"
onclick="editStudent('${student.id}')">

Edit

</button>

<button
class="btn-danger"
onclick="deleteStudent('${student.id}')">

Delete

</button>

</div>

</div>

`).join("");

}

function searchStudents(){

const value =
searchInput.value
.trim();

if(!value){

const students =
allStudents.filter(
u=>u.role==="student"
);

renderStudents(students);

return;

}

const result =
allStudents.filter(student=>{

return (

student.studentId
?.includes(value)

||

student.name
?.toLowerCase()
.includes(
value.toLowerCase()
)

);

});

renderStudents(result);

}

window.editStudent =
async function(id){

const student =
allStudents.find(
s=>s.id===id
);

if(!student) return;

const newName =
prompt(
"Student Name",
student.name || ""
);

if(newName===null)
return;

const newPhone =
prompt(
"Phone",
student.phone || ""
);

await updateDoc(
doc(db,"users",id),
{
name:newName,
phone:newPhone
}
);

alert("Updated");

loadStudents();

}

window.deleteStudent =
async function(id){

const confirmDelete =
confirm(
"Delete Student Data ?"
);

if(!confirmDelete)
return;

await deleteDoc(
doc(db,"users",id)
);

alert("Deleted");

loadStudents();

}