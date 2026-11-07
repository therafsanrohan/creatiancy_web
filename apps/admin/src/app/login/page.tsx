import { login } from './actions'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message: string }>
}) {
  const { message } = await searchParams

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FBFDF9] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-2xl shadow-xs border border-gray-200">
        <div className="text-center">
          <div className="h-8 flex items-center justify-center mx-auto mb-3">
            <img
              src="/creatiancy-logo.svg"
              alt="Creatiancy"
              className="h-7 w-auto object-contain"
            />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            Creatiancy Admin Portal
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Sign in to access executive administration and client operations
          </p>
        </div>

        <form className="mt-8 space-y-5" action={login} noValidate>
          <div className="space-y-4">
            <div>
              <label htmlFor="email-address" className="block text-xs font-semibold text-gray-700 mb-1">
                Email address
              </label>
              <input
                id="email-address"
                name="email"
                type="text"
                autoComplete="email"
                required
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                placeholder="admin@creatiancy.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-gray-700 mb-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                placeholder="••••••••"
              />
            </div>
          </div>

          {message && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg text-center font-medium">
              {message}
            </div>
          )}

          <div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#9B1C22] hover:bg-[#82151B] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors focus:outline-hidden"
            >
              Sign in to Dashboard
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
