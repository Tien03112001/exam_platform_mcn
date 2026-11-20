import { configApp } from '@adonisjs/eslint-config'

// database/schema.ts được sinh tự động sau mỗi lần migrate
export default [...configApp(), { ignores: ['database/schema.ts', '.adonisjs/**'] }]
