/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // 地は色味のない面、強い色は空の青1色だけ（主要ボタン・選択中・グラフ）。
        // 文字色はすべて白地で 4.5:1 以上（要件定義書 9章）
        bg: '#fafafa',
        surface: '#ffffff',
        surface2: '#f0f1f2',
        border: '#dfe2e4',
        ink: '#1b2125',
        accent: '#17608f',
        danger: '#c2352b',
        muted: '#555f66',
        subtle: '#667077',
      },
      // 日本語が詰まらないよう行間を広めに取る
      fontSize: {
        xs: ['0.8125rem', '1.6'],
        sm: ['0.875rem', '1.65'],
        base: ['1rem', '1.75'],
        lg: ['1.125rem', '1.6'],
        xl: ['1.375rem', '1.5'],
        '2xl': ['1.625rem', '1.4'],
        '3xl': ['2.25rem', '1.25'],
      },
      // 角丸は 6 / 8 / 12 の3段階だけ
      borderRadius: {
        lg: '6px',
        xl: '8px',
        '2xl': '8px',
        '3xl': '12px',
      },
      fontFamily: {
        sans: ['"Hiragino Sans"', '"Noto Sans JP"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
