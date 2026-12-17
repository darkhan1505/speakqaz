import { Faq, Features, Footer, Hero, LandingHeader, Pricing, Steps, StickyCta } from "@/components/landing/sections";

export default function LandingPage() {
  return (
    <div>
      <LandingHeader />
      <main>
        <Hero />
        <div className="lg:mx-auto lg:max-w-[1120px] lg:px-8">
          <Steps />
          <Features />
          <Pricing />
          <Faq />
        </div>
      </main>
      <Footer />
      <StickyCta />
    </div>
  );
}
