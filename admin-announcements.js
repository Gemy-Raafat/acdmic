import { db }
from "./firebase-config.js";

import {
collection,
addDoc,
getDocs,
deleteDoc,
doc,
serverTimestamp
}
from
"https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const form =
document.getElementById(
"announcementForm"
);

const list =
document.getElementById(
"announcementsList"
);

form.addEventListener(
"submit",
publishAnnouncement
);

loadAnnouncements();

async function publishAnnouncement(e){

e.preventDefault();

await addDoc(
collection(db,"announcements"),
{

title:
document.getElementById("title")
.value,

message:
document.getElementById("message")
.value,

createdAt:
serverTimestamp()

}
);

form.reset();

loadAnnouncements();

}

async function loadAnnouncements(){

const snap =
await getDocs(
collection(
db,
"announcements"
)
);

const data =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

if(data.length===0){

list.innerHTML=
"No Announcements";

return;

}

list.innerHTML=
data.map(item=>`

<div class="item">

<h3>
${item.title}
</h3>

<p>
${item.message}
</p>

<button
onclick="deleteAnnouncement('${item.id}')"
class="btn-danger">

Delete

</button>

</div>

`).join("");

}

window.deleteAnnouncement =
async function(id){

await deleteDoc(
doc(
db,
"announcements",
id
)
);

loadAnnouncements();

}