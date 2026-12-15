/** O único card da ficha de Fabula Ultima enquanto o motor não chega. */
export function EmConstrucao() {
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0">A ficha de Fabula Ultima está em construção.</p>
      <p className="m-0 text-muted-foreground">
        Por enquanto dá para criar a campanha, as fichas e rolar dados livres na bandeja. Atributos,
        classes, equipamento e feitiços chegam nos próximos passos.
      </p>
    </div>
  )
}

/** O topo fixo do celular: nada além do retrato e do nome (que ficam com a página). */
export function TopoDoCelular() {
  return null
}
