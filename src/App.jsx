import Home from "./pages/Home";
import About from "./pages/About";
import Login from "./pages/Login";
import Contact from "./pages/contact";
import Register from "./pages/Register";
import Products from "./pages/Products";
import VerifyEmail from "./pages/VerifyEmail";
import ProductDetail from "./pages/ProductDetail";
import AcceptInvite from "./pages/AcceptInvite";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AdminDashboard from "./pages/Admin/Dashboard";
import AdminInvites from "./pages/Admin/Invites";
import VendorDashboard from "./pages/Vendor/Dashboard";
import VendorProducts from "./pages/Vendor/ManageProducts";
import AdminShops from "./pages/Admin/Shops";
import VendorShop from "./pages/Vendor/Shop";
import Cart from "./pages/Cart";
import CartProvider from "./context/CartProvider";
import { Toaster } from "react-hot-toast";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

function App() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 antialiased">
      <Toaster 
        position="top-right"
        containerStyle={{
          top: 20,
          zIndex: 9999, 
        }} 
      />
      <BrowserRouter>
        <CartProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<Login />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/register" element={<Register />} />
          <Route path="/products" element={<Products />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/invites" element={<AdminInvites />} />
          <Route path="/admin/shops" element={<AdminShops />} />
          <Route path="/admin/accept-invite" element={<AcceptInvite />} />
          <Route path="/vendor/dashboard" element={<VendorDashboard />} />
          <Route path="/vendor/products" element={<VendorProducts />} />
          <Route path="/vendor/shop" element={<VendorShop />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Routes>
        </CartProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
