const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

const serviceAccount = require("./serviceAccountKey.json");

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

const courses = [
  {
    id: "computer-basic",
    title: "Computer Basic",
    description: "Introduction to computer basics and fundamentals.",
    imageUrl: ""
  },
  {
    id: "frontend-developer",
    title: "FrontEnd Developer",
    description: "HTML, CSS, JavaScript and Frontend development.",
    imageUrl: ""
  },
  {
    id: "network-programming",
    title: "Network Programming",
    description: "Network programming concepts and practical applications.",
    imageUrl: ""
  },
  {
    id: "ccna-1",
    title: "CCNA 1",
    description: "Cisco CCNA 1 networking fundamentals.",
    imageUrl: ""
  },
  {
    id: "analysis-and-icdl",
    title: "Analysis and ICDL",
    description: "System analysis and ICDL essentials.",
    imageUrl: ""
  }
];

async function seedCourses() {
  try {
    for (const course of courses) {
      await db.collection("courses").doc(course.id).set({
        title: course.title,
        description: course.description,
        imageUrl: course.imageUrl,
        createdAt: FieldValue.serverTimestamp()
      }, { merge: true });

      console.log(`تم إضافة المادة: ${course.title}`);
    }

    console.log("=================================");
    console.log("تم إضافة كل المواد بنجاح");
    console.log("=================================");
    process.exit(0);

  } catch (error) {
    console.error("حصل خطأ:", error);
    process.exit(1);
  }
}

seedCourses();