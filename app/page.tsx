import { Loader } from "@/components/Loader";

export default function Page() {
  return (
    <main>
      <header>
        <h1>krimsel</h1>
        <p>
          Build your own shelf.
          <br />
          This is a demo, nothing is sold.
        </p>
      </header>
      <Loader />
      <noscript>
        <p className="message">Please switch on JavaScript to build a shelf.</p>
      </noscript>
    </main>
  );
}
