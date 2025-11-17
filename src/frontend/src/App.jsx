import { useState } from 'react';
import { setAuthToken } from './api/apiClient';
import MerchantLoginPage from './features/auth/MerchantLoginPage';
import MerchantRegisterPage from './features/auth/MerchantRegisterPage';
import CustomerOtpLoginPage from './features/auth/CustomerOtpLoginPage';
import CouponCreationPage from './features/merchant/CouponCreationPage';
import MerchantAnalyticsPage from './features/merchant/MerchantAnalyticsPage';
import ApplyCouponPage from './features/customer/ApplyCouponPage';
import BrowseCouponsPage from './features/customer/BrowseCouponsPage';
import WalletPage from './features/customer/WalletPage';
import RedeemPage from './features/customer/RedeemPage';

export default function App() {
  const [session, setSession] = useState(null);
  const [view, setView] = useState('home');

  const handleLogin = (sessionData) => {
    setSession(sessionData);
    setAuthToken(sessionData.token);
    if (sessionData.role === 'merchant') setView('merchant-coupons');
    if (sessionData.role === 'customer') setView('customer-browse');
  };

  const logout = () => {
    setSession(null);
    setAuthToken(null);
    setView('home');
  };

  const navButtonClass = (key) =>
    view === key ? 'app-nav-active' : '';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-title-block">
          <h1>Couponify</h1>
          <span>
            <span className="app-badge">P44 · SE Project</span>
            <span>Virtual Coupon Distribution System</span>
          </span>
        </div>

        <div>
          {!session ? (
            <div className="app-nav">
              <button
                className={navButtonClass('merchant-login')}
                onClick={() => setView('merchant-login')}
              >
                Merchant Login
              </button>
              <button
                className={navButtonClass('merchant-register')}
                onClick={() => setView('merchant-register')}
              >
                Merchant Register
              </button>
              <button
                className={navButtonClass('customer-login')}
                onClick={() => setView('customer-login')}
              >
                Customer OTP Login
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {session.role === 'merchant' && (
                <div className="app-nav">
                  <button
                    className={navButtonClass('merchant-coupons')}
                    onClick={() => setView('merchant-coupons')}
                  >
                    Campaigns
                  </button>
                  <button
                    className={navButtonClass('merchant-analytics')}
                    onClick={() => setView('merchant-analytics')}
                  >
                    Analytics
                  </button>
                </div>
              )}
              {session.role === 'customer' && (
                <div className="app-nav">
                  <button
                    className={navButtonClass('customer-browse')}
                    onClick={() => setView('customer-browse')}
                  >
                    Browse
                  </button>
                  <button
                    className={navButtonClass('customer-apply')}
                    onClick={() => setView('customer-apply')}
                  >
                    Validate
                  </button>
                  <button
                    className={navButtonClass('customer-wallet')}
                    onClick={() => setView('customer-wallet')}
                  >
                    Wallet
                  </button>
                  <button
                    className={navButtonClass('customer-redeem')}
                    onClick={() => setView('customer-redeem')}
                  >
                    Redeem
                  </button>
                </div>
              )}
              <button className="btn btn-outline btn-small" onClick={logout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <section className="app-main">
        <div className="app-card">
          {/* Auth views */}
          {!session && view === 'merchant-login' && (
            <>
              <h2>Merchant Login</h2>
              <p className="subtle">
                Sign in to manage campaigns, generate coupons, and track
                redemptions.
              </p>
              <MerchantLoginPage onLogin={handleLogin} />
            </>
          )}

          {!session && view === 'merchant-register' && (
            <>
              <h2>Merchant Registration</h2>
              <p className="subtle">
                Create a merchant account to start issuing digital coupons.
              </p>
              <MerchantRegisterPage onLogin={handleLogin} />
            </>
          )}

          {!session && view === 'customer-login' && (
            <>
              <h2>Customer OTP Login</h2>
              <p className="subtle">
                Login with your phone number. We&apos;ll send a one-time
                password for verification.
              </p>
              <CustomerOtpLoginPage onLogin={handleLogin} />
            </>
          )}

          {/* Merchant views */}
          {session && session.role === 'merchant' && view === 'merchant-coupons' && (
            <>
              <h2>Merchant Console</h2>
              <p className="subtle">
                Create campaigns and generate unique, fraud-proof coupon codes.
              </p>
              <CouponCreationPage />
            </>
          )}

          {session && session.role === 'merchant' && view === 'merchant-analytics' && (
            <>
              <h2>Analytics</h2>
              <p className="subtle">
                View coupon performance, redemptions and active campaigns.
              </p>
              <MerchantAnalyticsPage />
            </>
          )}

          {/* Customer views */}
          {session && session.role === 'customer' && view === 'customer-apply' && (
            <>
              <h2>Validate & Claim Coupon</h2>
              <p className="subtle">
                Enter a coupon code to validate it, then claim it to your wallet.
              </p>
              <ApplyCouponPage />
            </>
          )}

          {session && session.role === 'customer' && view === 'customer-browse' && (
            <>
              <h2>Browse Active Coupons</h2>
              <p className="subtle">
                Explore all active campaigns and claim coupons to your wallet.
              </p>
              <BrowseCouponsPage />
            </>
          )}

          {session && session.role === 'customer' && view === 'customer-wallet' && (
            <>
              <h2>My Wallet</h2>
              <p className="subtle">
                View your claimed coupons and redeem them at checkout.
              </p>
              <WalletPage />
            </>
          )}

          {session && session.role === 'customer' && view === 'customer-redeem' && (
            <>
              <h2>Redeem Coupon</h2>
              <p className="subtle">
                Enter a coupon code to redeem it using code / QR / OTP method.
              </p>
              <RedeemPage />
            </>
          )}

          {/* Landing */}
          {!session && view === 'home' && (
            <>
              <h2>Welcome to Couponify</h2>
              <p className="subtle">
                A virtual coupon distribution system where merchants publish
                campaigns and customers redeem secure digital coupons.
              </p>
              <div className="form-grid">
                <button
                  className="btn btn-primary"
                  onClick={() => setView('merchant-login')}
                >
                  Get Started as Merchant
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => setView('customer-login')}
                >
                  Continue as Customer
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
