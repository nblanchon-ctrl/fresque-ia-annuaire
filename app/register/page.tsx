import { redirect } from 'next/navigation'

// Les comptes sont créés par l'administrateur : plus d'inscription libre.
export default function RegisterPage() {
  redirect('/')
}
