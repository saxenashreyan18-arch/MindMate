export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f8f9fa',
          100: '#e8eef5',
          500: '#5b7fbf',
          600: '#4a6fa3',
          700: '#39588d',
        },
        accent: {
          50: '#faf8f3',
          500: '#d4a574',
          600: '#c89456',
        },
        calm: {
          50: '#f0f9f8',
          500: '#6ba794',
          600: '#5a9884',
        },
        mindful: {
          light: '#e8f4f8',
          DEFAULT: '#d4e8f0',
        },
      },
      spacing: {
        '0.5': '0.125rem',
      },
    },
  },
  plugins: [],
};
