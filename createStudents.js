const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

const serviceAccount = require("./serviceAccountKey.json");

initializeApp({
  credential: cert(serviceAccount)
});

const auth = getAuth();
const db = getFirestore();

const START_ID = 2720100;
const END_ID = 2720700;
const STUDENT_PASSWORD = "123456789";

const ADMIN_EMAIL = "gamal@admin.com";
const ADMIN_PASSWORD = "01002350377";

async function createOrGetUser(email, password) {
  try {
    const existingUser = await auth.getUserByEmail(email);
    console.log(`موجود بالفعل: ${email}`);
    return existingUser;
  } catch (error) {
    if (error.code === "auth/user-not-found") {
      const newUser = await auth.createUser({
        email: email,
        password: password,
        emailVerified: true,
        disabled: false
      });

      console.log(`تم إنشاء الحساب: ${email}`);
      return newUser;
    }

    throw error;
  }
}

async function createAdmin() {
  console.log("جاري تجهيز حساب الأدمن...");

  const adminUser = await createOrGetUser(ADMIN_EMAIL, ADMIN_PASSWORD);

  await db.collection("users").doc(adminUser.uid).set({
    uid: adminUser.uid,
    email: ADMIN_EMAIL,
    role: "admin",
    name: "Gamal Admin",
    createdAt: FieldValue.serverTimestamp()
  }, { merge: true });

  console.log("تم تجهيز الأدمن بنجاح");
}

async function createStudents() {
  console.log("بدأ إنشاء الطلاب...");

  let createdCount = 0;
  let existingCount = 0;
  let failedCount = 0;

  for (let id = START_ID; id <= END_ID; id++) {
    const email = `${id}@codetech.com`;

    try {
      let user;

      try {
        user = await auth.getUserByEmail(email);
        existingCount++;
        console.log(`موجود بالفعل: ${email}`);
      } catch (error) {
        if (error.code === "auth/user-not-found") {
          user = await auth.createUser({
            email: email,
            password: STUDENT_PASSWORD,
            emailVerified: true,
            disabled: false
          });

          createdCount++;
          console.log(`تم إنشاء الطالب: ${email}`);
        } else {
          throw error;
        }
      }

      await db.collection("users").doc(user.uid).set({
        uid: user.uid,
        email: email,
        role: "student",
        studentId: String(id),
        name: `Student ${id}`,
        program: "Information Technology Program",
        createdAt: FieldValue.serverTimestamp()
      }, { merge: true });

    } catch (error) {
      failedCount++;
      console.log(`خطأ عند الطالب ${email}: ${error.message}`);
    }
  }

  console.log("=================================");
  console.log("انتهت العملية");
  console.log(`تم إنشاء جديد: ${createdCount}`);
  console.log(`كان موجود بالفعل: ${existingCount}`);
  console.log(`فشل: ${failedCount}`);
  console.log("=================================");
}

async function main() {
  try {
    await createAdmin();
    await createStudents();
    process.exit(0);
  } catch (error) {
    console.error("حصل خطأ كبير:", error);
    process.exit(1);
  }
}

main();