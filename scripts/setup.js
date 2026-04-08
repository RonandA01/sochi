import { execSync } from 'child_process'

const components = [
  'button', 'input', 'label', 'card', 'badge',
  'dialog', 'alert-dialog', 'select', 'table',
  'form', 'skeleton', 'dropdown-menu', 'separator',
  'avatar', 'sheet', 'tabs', 'tooltip', 'sonner',
  'scroll-area', 'progress', 'popover', 'command',
]

console.log('🚀 Installing shadcn/ui components...')
execSync(
  `npx shadcn@latest add ${components.join(' ')} --yes`,
  { stdio: 'inherit' }
)
console.log('✅ shadcn/ui components installed!')
console.log('\n📋 Next steps:')
console.log('1. Copy .env.example to .env and fill in your Supabase credentials')
console.log('2. Run the SQL migration in supabase/migrations/001_initial.sql on your Supabase project')
console.log('3. npm run dev')
