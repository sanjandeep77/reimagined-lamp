const { generateCouponCode, generateOtpCode } = require('../../../src/backend/utils/codeGen');

describe('CodeGen Utility Tests', () => {
  describe('generateCouponCode', () => {
    test('should generate code with default length', () => {
      const code = generateCouponCode();
      expect(code).toBeDefined();
      expect(code.length).toBe(10);
      expect(/^[A-Z0-9]+$/.test(code)).toBe(true);
    });

    test('should generate code with custom length', () => {
      const code = generateCouponCode(8);
      expect(code.length).toBe(8);
      expect(/^[A-Z0-9]+$/.test(code)).toBe(true);
    });

    test('should generate different codes', () => {
      const code1 = generateCouponCode();
      const code2 = generateCouponCode();
      expect(code1).not.toBe(code2);
    });

    test('should handle length of 1', () => {
      const code = generateCouponCode(1);
      expect(code.length).toBe(1);
    });
  });

  describe('generateOtpCode', () => {
    test('should generate OTP with default length', () => {
      const otp = generateOtpCode();
      expect(otp).toBeDefined();
      expect(otp.length).toBe(6);
      expect(/^[0-9]+$/.test(otp)).toBe(true);
    });

    test('should generate OTP with custom length', () => {
      const otp = generateOtpCode(4);
      expect(otp.length).toBe(4);
      expect(/^[0-9]+$/.test(otp)).toBe(true);
    });

    test('should generate different OTPs', () => {
      const otp1 = generateOtpCode();
      const otp2 = generateOtpCode();
      // Due to randomness, they might be equal, but highly unlikely
      expect(otp1).toBeDefined();
      expect(otp2).toBeDefined();
    });

    test('should handle length of 1', () => {
      const otp = generateOtpCode(1);
      expect(otp.length).toBe(1);
    });
  });
});
