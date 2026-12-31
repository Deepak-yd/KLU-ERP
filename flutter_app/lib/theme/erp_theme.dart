import 'package:flutter/material.dart';

/// Design tokens derived from design-system/klu-erp/MASTER.md (UI/UX Pro Max).
class ErpTokens {
  static const Color primaryNavy = Color(0xFF1E3A5F);
  static const Color secondaryBlue = Color(0xFF2563EB);
  static const Color accentGreen = Color(0xFF16A34A);
  static const Color lightBackground = Color(0xFFF8FAFC);
  static const Color lightForeground = Color(0xFF0F172A);
  static const Color lightMuted = Color(0xFFE9EEF5);
  static const Color lightMutedForeground = Color(0xFF475569);
  static const Color lightBorder = Color(0xFFCBD5E1);
  static const Color destructive = Color(0xFFDC2626);

  static const Color darkBackground = Color(0xFF050811);
  static const Color darkSurface = Color(0xFF0B1220);
  static const Color darkCard = Color(0xFF111A2E);
  static const Color darkForeground = Color(0xFFF8FAFC);
  static const Color darkMutedForeground = Color(0xFF94A3B8);
  static const Color darkBorder = Color(0xFF24324B);

  static const double spaceXs = 4;
  static const double spaceSm = 8;
  static const double spaceMd = 16;
  static const double spaceLg = 24;
  static const double spaceXl = 32;
}

class ErpTheme {
  static ThemeData light() {
    const scheme = ColorScheme.light(
      primary: ErpTokens.primaryNavy,
      onPrimary: Colors.white,
      secondary: ErpTokens.secondaryBlue,
      onSecondary: Colors.white,
      tertiary: ErpTokens.accentGreen,
      onTertiary: Colors.white,
      surface: Colors.white,
      onSurface: ErpTokens.lightForeground,
      surfaceContainerHighest: ErpTokens.lightMuted,
      onSurfaceVariant: ErpTokens.lightMutedForeground,
      outline: ErpTokens.lightBorder,
      error: ErpTokens.destructive,
      onError: Colors.white,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: ErpTokens.lightBackground,
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: ErpTokens.lightBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: ErpTokens.lightBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: ErpTokens.lightBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: ErpTokens.primaryNavy, width: 2),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          minimumSize: const Size(48, 48),
          backgroundColor: ErpTokens.accentGreen,
          foregroundColor: Colors.white,
          textStyle: const TextStyle(fontWeight: FontWeight.w700, letterSpacing: 0.3),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(48, 48),
          foregroundColor: ErpTokens.primaryNavy,
          side: const BorderSide(color: ErpTokens.primaryNavy, width: 1.5),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      ),
    );
  }

  static ThemeData dark() {
    const scheme = ColorScheme.dark(
      primary: ErpTokens.secondaryBlue,
      onPrimary: Colors.white,
      secondary: Color(0xFF60A5FA),
      onSecondary: ErpTokens.darkBackground,
      tertiary: Color(0xFF22C55E),
      onTertiary: ErpTokens.darkBackground,
      surface: ErpTokens.darkCard,
      onSurface: ErpTokens.darkForeground,
      surfaceContainerHighest: ErpTokens.darkSurface,
      onSurfaceVariant: ErpTokens.darkMutedForeground,
      outline: ErpTokens.darkBorder,
      error: Color(0xFFEF4444),
      onError: Colors.white,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: ErpTokens.darkBackground,
      cardTheme: CardThemeData(
        color: ErpTokens.darkCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: ErpTokens.darkBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: ErpTokens.darkSurface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: ErpTokens.darkBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: ErpTokens.darkBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: ErpTokens.secondaryBlue, width: 2),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          minimumSize: const Size(48, 48),
          backgroundColor: const Color(0xFF22C55E),
          foregroundColor: ErpTokens.darkBackground,
          textStyle: const TextStyle(fontWeight: FontWeight.w700, letterSpacing: 0.3),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(48, 48),
          foregroundColor: ErpTokens.darkForeground,
          side: const BorderSide(color: ErpTokens.darkBorder, width: 1.5),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      ),
    );
  }
}
