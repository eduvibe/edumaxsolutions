import { LearnLegalPage } from "@/components/platform/LearnLegalPage";
import Link from "next/link";
export const metadata = { title: "Privacy notice | EduMax Learn", description: "Learn how information submitted to EduMax Learn is used." };
export default function LearnPrivacy() {
  return <LearnLegalPage title="Privacy notice" intro="This notice covers EduMax Learn resources and contribution submissions. Other EduMax services have their own notices.">
    <section><h2>Browsing and contributions</h2><p>Students can browse public learning resources without creating an account. When you contribute, we ask for your name, email, optional school, class, subject and submitted content. We use these details to review the work, contact you about it and credit you if you choose.</p></section>
    <section><h2>Sharing and retention</h2><p>EduMax reviewers use submissions for editorial review. A credited name may appear with published material when you choose to be credited. Service providers may process information needed to operate Learn. We retain submissions while needed for review and publication purposes.</p></section>
    <section><h2>Choices and requests</h2><p>You may ask about access, correction, deletion or withdrawal of a submission, subject to applicable law. <Link href="/contact">Contact EduMax</Link> with the topic and the email used to submit. Do not include pupil records in submissions.</p></section>
    <section><h2>Browser storage and media</h2><p>Read the <Link href="/learn/cookies">cookie policy</Link> for theme storage and information about external video providers.</p></section>
  </LearnLegalPage>;
}
