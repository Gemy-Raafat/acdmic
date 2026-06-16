import { auth, db }
from "./firebase-config.js";

import {
signOut
}
from
"https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

import {
collection,
addDoc,
getDocs,
deleteDoc,
doc,
updateDoc,
serverTimestamp
}
from
"https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const courseForm =
document.getElementById(
"courseForm"
);

const coursesList =
document.getElementById(
"coursesList"
);

const logoutBtn =
document.getElementById(
"logoutBtn"
);

logoutBtn.addEventListener(
"click",
async ()=>{

await signOut(auth);

window.location.href =
"index.html";

});

courseForm.addEventListener(
"submit",
addCourse
);

loadCourses();

async function addCourse(e){

e.preventDefault();

await addDoc(
collection(db,"courses"),
{

title:
document.getElementById(
"courseTitle"
).value,

description:
document.getElementById(
"courseDescription"
).value,

imageUrl:
document.getElementById(
"courseImage"
).value,

createdAt:
serverTimestamp()

}
);

courseForm.reset();

loadCourses();

}

async function loadCourses(){

const snap =
await getDocs(
collection(db,"courses")
);

const data =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

if(data.length===0){

coursesList.innerHTML=
`
<div class="warning-msg">
No Courses Yet
</div>
`;

return;

}

coursesList.innerHTML=
data.map(course=>`

<div class="item">

<h3>
${course.title}
</h3>

<p>
${course.description || ""}
</p>

<div class="small-actions">

<button
class="btn-blue"
onclick="editCourse('${course.id}')">

Edit

</button>

<button
class="btn-danger"
onclick="deleteCourse('${course.id}')">

Delete

</button>

</div>

</div>

`).join("");

}

window.editCourse =
async function(id){

const snap =
await getDocs(
collection(db,"courses")
);

const courses =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

const course =
courses.find(
c=>c.id===id
);

if(!course)
return;

const newTitle =
prompt(
"Course Name",
course.title
);

if(newTitle===null)
return;

const newDescription =
prompt(
"Description",
course.description || ""
);

await updateDoc(
doc(
db,
"courses",
id
),
{

title:newTitle,

description:
newDescription

}
);

loadCourses();

}

window.deleteCourse =
async function(id){

const confirmDelete =
confirm(
"Delete Course ?"
);

if(!confirmDelete)
return;

await deleteDoc(
doc(
db,
"courses",
id
)
);

loadCourses();

}