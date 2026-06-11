/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './js/**/*.js'],
  theme: {
    extend: {
      colors: {
        cloud:  '#F5F4FB',
        lilac:  '#EAE6F7',
        sky:    { light: '#DCE6F9', DEFAULT: '#8FAEDC', deep: '#5C7FC0' },
        violet: { light: '#E3DCF7', DEFAULT: '#9B8CD9', deep: '#7C6BC4' },
        frost:  '#E1E9FA',
        ink:    { light: '#757293', DEFAULT: '#403D5E' },
      },
      fontFamily: {
        display: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
        body:    ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
      },
      borderRadius: { blob: '2.5rem' },
    },
  },
  plugins: [],
};
