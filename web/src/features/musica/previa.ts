import { create } from 'zustand'

/** O mestre está ouvindo uma música só ele: a mesa segue tocando, muda só para ele. */
export const usePrevia = create<{ ouvindo: boolean }>()(() => ({ ouvindo: false }))
