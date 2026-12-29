const colors = Object.fromEntries(
  [
    'background',
    'foreground',
    'primary',
    'primary-foreground',
    'secondary',
    'secondary-foreground',
    'muted',
    'muted-foreground',
    'border',
    'input',
    'ring',
    'accent',
    'accent-foreground',
    'destructive',
    'destructive-foreground',
  ].map((key) => [key, 'hsl(var(--' + key + ') / <alpha-value>)']),
)
module.exports = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: { colors } },
  plugins: [require('tailwindcss-animate')],
}
