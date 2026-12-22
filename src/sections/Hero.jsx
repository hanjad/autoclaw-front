import SearchForm from "../components/SearchForm";

const Hero = () => (
    <section className="rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#312e81] px-6 py-14 sm:px-12 sm:py-20">
      <div className="max-w-2xl text-left">
        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Find the part your car needs
        </h1>
        <p className="mt-4 text-lg text-gray-300">
          Shop auto parts from vendors across Nigeria and pay securely with Paystack.
        </p>
        <SearchForm id="hero-search" large className="mt-8" />
      </div>
    </section>
);

export default Hero;