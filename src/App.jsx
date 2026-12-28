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
import AdminOrders from "./pages/Admin/Orders";
import AdminPayouts from "./pages/Admin/Payouts";
import VendorShop from "./pages/Vendor/Shop";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import CheckoutComplete from "./pages/CheckoutComplete";
import Orders from "./pages/Orders";
import VendorOrders from "./pages/Vendor/Orders";
import CartProvider from "./context/CartProvider";
import ResetPassword from "./pages/ResetPassword.jsx"
import ForgotPassword from "./pages/ForgotPassword.jsx"
import GuestOnlyRoute from "./components/GuestOnlyRoute";
import { Toaster } from "react-hot-toast";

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
          <Route element={<GuestOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route path="/contact" element={<Contact />} />
          <Route path="/products" element={<Products />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/checkout/complete" element={<CheckoutComplete />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/invites" element={<AdminInvites />} />
          <Route path="/admin/shops" element={<AdminShops />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/payouts" element={<AdminPayouts />} />
          <Route path="/admin/accept-invite" element={<AcceptInvite />} />
          <Route path="/vendor/dashboard" element={<VendorDashboard />} />
          <Route path="/vendor/products" element={<VendorProducts />} />
          <Route path="/vendor/shop" element={<VendorShop />} />
          <Route path="/vendor/orders" element={<VendorOrders />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Routes>
        </CartProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
