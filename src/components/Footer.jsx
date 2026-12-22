import { Link } from "react-router-dom";

const links = [
    { to: "/", label: "Home" },
    { to: "/products", label: "Shop" },
    { to: "/about", label: "About" },
];

const Footer = () => (
    <footer className="bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#312e81] text-gray-300">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-12 text-left sm:flex-row sm:justify-between">
            <div>
                <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="" className="h-10 w-10" />
                    <span className="text-2xl font-bold text-white">Autoclaw</span>
                </div>
                <p className="mt-3 text-sm text-gray-400">Nigeria’s marketplace for auto parts.</p>
            </div>

            <nav aria-label="Footer">
                <ul className="flex gap-6 text-sm">
                    {links.map((l) => (
                        <li key={l.to}>
                            <Link to={l.to} className="hover:text-orange-400">
                                {l.label}
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </div>

        <div className="border-t border-white/10 py-4 text-center text-sm text-gray-400">
            © {new Date().getFullYear()} Autoclaw. All rights reserved.
        </div>
    </footer>
);

export default Footer;