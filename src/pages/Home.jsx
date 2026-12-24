import { Link } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Category from "../sections/Category";
import Products from "../sections/Products";
import Hero from "../sections/Hero";
import SellerCta from "../sections/sellerCta";

function Home() {
    return (
        <div className="min-h-screen bg-white dark:bg-gray-900">
            <Header />  
            <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                <Hero />
                <Category />
                <Products quantity={8} />
                <SellerCta />
            </main>
            <Footer />
        </div>
    );
}

export default Home;