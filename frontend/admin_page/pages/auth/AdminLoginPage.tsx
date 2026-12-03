/**
 * @file frontend/admin_page/pages/auth/AdminLoginPage.tsx
 * @description Trang đăng nhập Admin và biểu mẫu thiết lập tài khoản Super Admin lần đầu.
 */

import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAdminAuth } from '../../hooks/useAdminAuth';

export const AdminLoginPage: React.FC<{
  onBackStorefront: () => void;
}> = ({ onBackStorefront }) => {
  const { authStatus, setupSuperAdmin, login } = useAdminAuth();
  const isFirstRunSetup = Boolean(authStatus?.needsSetup);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Mật khẩu quản trị cần tối thiểu 8 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setSubmitting(true);
    try {
      await setupSuperAdmin({ name, email, phone, password });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thiết lập tài khoản.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Vui lòng nhập mật khẩu.');
      return;
    }
    setSubmitting(true);
    try {
      await login(identifier, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={onBackStorefront}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#DC2626] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay về website bán hàng GPA Tools</span>
        </button>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 border-b border-[#F4F4F5] pb-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DC2626] text-lg font-bold text-white">
              G
            </span>
            <div>
              <h1 className="text-lg font-bold text-[#0A0A0A]">
                {isFirstRunSetup
                  ? 'Thiết lập Quản trị viên đầu tiên'
                  : 'Đăng nhập GPA Admin'}
              </h1>
              <p className="text-xs text-[#71717A]">
                Hệ thống quản trị vận hành GPA Tools & Equipment
              </p>
            </div>
          </div>

          {isFirstRunSetup && (
            <div className="mt-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-xs text-[#1E3A8A]">
              <div className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
                <span>Khởi tạo lần đầu trên máy chủ</span>
              </div>
              <p className="mt-1 leading-relaxed">
                Hệ thống chưa có tài khoản Super Admin. Hãy tạo tài khoản đầu tiên bên dưới; mật
                khẩu được băm an toàn bằng <code className="font-semibold">scrypt</code> trên máy
                chủ và khóa biểu mẫu này sau khi hoàn tất.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isFirstRunSetup ? (
            <form onSubmit={handleSetupSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="setup-name" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Họ tên quản trị viên *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="setup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Gia Phúc"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-3 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="setup-email" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Email đăng nhập *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="setup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@gpatools.vn"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-3 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="setup-phone" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Số điện thoại (tùy chọn)
                </label>
                <input
                  id="setup-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="090xxxxxxx"
                  className="h-10 w-full rounded-lg border border-[#D4D4D8] px-3 text-sm focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="setup-pass" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Mật khẩu (tối thiểu 8 ký tự) *
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="setup-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu bảo mật"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-10 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A] cursor-pointer"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="setup-confirm" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Xác nhận mật khẩu *
                </label>
                <input
                  id="setup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  className="h-10 w-full rounded-lg border border-[#D4D4D8] px-3 text-sm focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-lg bg-[#DC2626] text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Đang thiết lập...' : 'Tạo Super Admin & Vào hệ thống'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="login-id" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Email hoặc Số điện thoại nhân viên
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="login-id"
                    type="text"
                    required={!authStatus?.envPasscodeConfigured}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="nhanvien@gpatools.vn"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-3 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-pass" className="mb-1.5 block text-xs font-medium text-[#0A0A0A]">
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                  <input
                    id="login-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="h-10 w-full rounded-lg border border-[#D4D4D8] pr-10 pl-9 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A] cursor-pointer"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-lg bg-[#DC2626] text-sm font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Đang xác thực...' : 'Đăng nhập quản trị'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
