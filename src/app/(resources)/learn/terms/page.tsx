import { LearnLegalPage } from "@/components/platform/LearnLegalPage";
import Link from "next/link";
export const metadata = { title: "Terms and conditions | EduMax Learn", description: "Terms for using and crediting free EduMax Learn teaching and learning resources." };
export default function LearnTerms() {
  return <LearnLegalPage title="Terms and conditions" intro="These terms cover the use of EduMax Learn and its learning and teaching resources.">
    <section><h2>Free use of resources</h2><p>Unless a resource states otherwise, EduMax grants permission to use, copy, adapt and share its published Learn materials for commercial and non-commercial purposes without a fee. Credit EduMax Learn and any named contributor in a reasonable way, and indicate significant changes. You may move or remove a logo if the credit remains clear elsewhere.</p></section>
    <section><h2>Third-party material</h2><p>Videos, images, extracts and other third-party works may have separate terms. Check the rights notice on each resource and obtain permission where required. These terms do not grant rights that EduMax does not hold.</p></section>
    <section><h2>Contributions</h2><p>Submit only work you created or have permission to share. Identify sources and avoid including pupil names or other personal information. If selected, EduMax may edit, format and publish your contribution under the permission you grant on the submission form. Credit is offered according to your submitted preference.</p></section>
    <section><h2>Using the service</h2><p>Use Learn lawfully and respectfully. Resources are provided for educational use and may require adaptation for a particular class. We may correct or withdraw materials as the collection develops. Nothing here limits rights that cannot lawfully be excluded.</p></section>
    <section><h2>Questions and corrections</h2><p>For a credit correction, rights concern or question about these terms, <Link href="/contact">contact EduMax</Link> and identify the resource.</p></section>
  </LearnLegalPage>;
}
