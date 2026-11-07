import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'

export default async function TodosPage() {
 const cookieStore = await cookies()
 const supabase = await createClient(cookieStore)

 const { data: todos } = await supabase.from('todos').select()

 return (
 <div className="p-8 max-w-xl mx-auto">
 <h1 className="text-xl font-bold mb-4">Todos</h1>
 <ul className="space-y-2">
 {todos?.map((todo: any) => (
 <li key={todo.id} className="p-2 border rounded bg-white ">
 {todo.name || todo.title}
 </li>
 ))}
 {(!todos || todos.length === 0) && (
 <li className="text-zinc-500 text-sm">No todos found in Supabase table.</li>
 )}
 </ul>
 </div>
 )
}

