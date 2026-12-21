import { LearnLegalPage } from "@/components/platform/LearnLegalPage";
import Link from "next/link";
export const metadata = { title: "Cookie policy | EduMax Learn", description: "How cookies and browser storage relate to EduMax Learn." };
export default function LearnCookies() {
  return <LearnLegalPage title="Cookie policy" intro="This notice explains browser storage and third-party media on EduMax Learn.">
    <section><h2>Cookies and browser storage</h2><p>Cookies and local storage can remember preferences or support a session. Learn stores your light or dark theme preference in your browser under the name learn_theme. You can remove this preference through your browser’s site-data settings.</p></section>
    <section><h2>Embedded media</h2><p>When a lesson includes a video, the player may connect to its provider. Providers such as YouTube, Vimeo and Dailymotion may process device or usage information under their own policies. You can also follow the link to watch on the provider’s site.</p></section>
    <section><h2>Managing storage</h2><p>Your browser settings let you view, block or delete cookies and site data. Blocking storage may affect preferences or session features. Consult your browser’s help for instructions.</p></section>
    <section><h2>More information</h2><p>Read the <Link href="/learn/privacy">Learn privacy notice</Link> or <Link href="/contact">contact EduMax</Link> with questions.</p></section>
  </LearnLegalPage>;
}
