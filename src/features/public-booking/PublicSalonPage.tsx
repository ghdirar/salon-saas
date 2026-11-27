import { useParams } from 'react-router-dom'

/**
 * Public, unauthenticated booking page for a single salon.
 * Full 4-step booking flow is implemented in Phase 6.
 */
export function PublicSalonPage() {
  const { slug } = useParams<{ slug: string }>()

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-xl font-semibold">Salon : {slug}</h1>
      <p className="text-gray-600">Le parcours de réservation sera disponible ici (Phase 6).</p>
    </main>
  )
}
