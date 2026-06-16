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

const materialForm =
document.getElementById(
"materialForm"
);

const courseSelect =
document.getElementById(
"courseSelect"
);

const materialsList =
document.getElementById(
"materialsList"
);

materialForm.addEventListener(
"submit",
addMaterial
);

loadCourses();
loadMaterials();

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

async function addMaterial(e){

e.preventDefault();

await addDoc(
collection(db,"materials"),
{

courseId:
courseSelect.value,

week:
Number(
document
.getElementById(
"weekNumber"
)
.value
),

type:
document
.getElementById(
"materialType"
)
.value,

title:
document
.getElementById(
"materialTitle"
)
.value,

fileUrl:
document
.getElementById(
"fileUrl"
)
.value,

createdAt:
serverTimestamp()

}
);

materialForm.reset();

loadMaterials();

}

async function loadMaterials(){

const snap =
await getDocs(
collection(db,"materials")
);

const data =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

if(data.length===0){

materialsList.innerHTML=
`
No Materials Yet
`;

return;

}

materialsList.innerHTML=
data.map(item=>`

<div class="item">

<h3>

${item.title}

</h3>

<p>

Week:
${item.week}

</p>

<p>

Type:
${item.type}

</p>

<div class="small-actions">

<button
class="btn-blue"
onclick="editMaterial('${item.id}')">

Edit

</button>

<button
class="btn-danger"
onclick="deleteMaterial('${item.id}')">

Delete

</button>

</div>

</div>

`).join("");

}

window.deleteMaterial =
async function(id){

const confirmDelete =
confirm(
"Delete Material ?"
);

if(!confirmDelete)
return;

await deleteDoc(
doc(
db,
"materials",
id
)
);

loadMaterials();

}

window.editMaterial =
async function(id){

const snap =
await getDocs(
collection(db,"materials")
);

const materials =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

const material =
materials.find(
m=>m.id===id
);

if(!material)
return;

const newTitle =
prompt(
"Title",
material.title
);

if(newTitle===null)
return;

await updateDoc(
doc(
db,
"materials",
id
),
{

title:newTitle

}
);

loadMaterials();

}