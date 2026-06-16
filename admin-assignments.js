import { db }
from "./firebase-config.js";

import {
collection,
getDocs,
addDoc,
deleteDoc,
doc,
updateDoc,
serverTimestamp
}
from
"https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const form =
document.getElementById(
"assignmentForm"
);

const courseSelect =
document.getElementById(
"courseSelect"
);

const assignmentsList =
document.getElementById(
"assignmentsList"
);

const submissionsList =
document.getElementById(
"submissionsList"
);

form.addEventListener(
"submit",
addAssignment
);

loadCourses();
loadAssignments();
loadSubmissions();

async function loadCourses(){

const snap =
await getDocs(
collection(db,"courses")
);

const courses =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

courseSelect.innerHTML =
courses.map(course=>`

<option value="${course.id}">

${course.title}

</option>

`).join("");

}

async function addAssignment(e){

e.preventDefault();

await addDoc(
collection(db,"assignments"),
{

courseId:
courseSelect.value,

title:
document
.getElementById(
"assignmentTitle"
)
.value,

description:
document
.getElementById(
"assignmentDescription"
)
.value,

fileUrl:
document
.getElementById(
"assignmentUrl"
)
.value,

deadline:
document
.getElementById(
"deadline"
)
.value,

createdAt:
serverTimestamp()

}
);

form.reset();

loadAssignments();

}

async function loadAssignments(){

const snap =
await getDocs(
collection(db,"assignments")
);

const data =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

if(data.length===0){

assignmentsList.innerHTML=
`
No Assignments
`;

return;

}

assignmentsList.innerHTML=
data.map(item=>`

<div class="item">

<h3>

${item.title}

</h3>

<p>

${item.description}

</p>

<p>

Deadline:

${item.deadline}

</p>

<div class="small-actions">

<button
class="btn-blue"
onclick="editAssignment('${item.id}')">

Edit

</button>

<button
class="btn-danger"
onclick="deleteAssignment('${item.id}')">

Delete

</button>

</div>

</div>

`).join("");

}

window.deleteAssignment =
async function(id){

const confirmDelete =
confirm(
"Delete Assignment ?"
);

if(!confirmDelete)
return;

await deleteDoc(
doc(
db,
"assignments",
id
)
);

loadAssignments();

}

window.editAssignment =
async function(id){

const title =
prompt(
"New Title"
);

if(!title)
return;

await updateDoc(
doc(
db,
"assignments",
id
),
{
title
}
);

loadAssignments();

}

async function loadSubmissions(){

const snap =
await getDocs(
collection(
db,
"submissions"
)
);

const data =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

if(data.length===0){

submissionsList.innerHTML=
`
No Submissions
`;

return;

}

submissionsList.innerHTML=
data.map(item=>`

<div class="item">

<h3>

${item.studentName}

</h3>

<p>

ID:

${item.studentId}

</p>

<p>

Assignment:

${item.assignmentTitle}

</p>

<a
target="_blank"
href="${item.submissionUrl}">

Open File

</a>

</div>

`).join("");

}