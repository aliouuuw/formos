import { Add01Icon, Delete02Icon } from '@hugeicons/core-free-icons'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { PageHeader } from '#/components/page-header'
import {
  Button,
  Icon,
  Input,
  Label,
  Panel,
  PanelBody,
  PanelHeader,
} from '#/components/ui'
import { slugifyAgent } from '#/lib/campaigns/agents'
import { leadAgingRules } from '#/lib/lead-admin'
import { orpc } from '#/orpc/client'

type ParametresSearch = {
  campaign?: string
}

export const Route = createFileRoute('/admin/parametres')({
  validateSearch: (search: Record<string, unknown>): ParametresSearch => ({
    campaign: typeof search.campaign === 'string' && search.campaign ? search.campaign : undefined,
  }),
  component: ParametresPage,
})

type AgentRow = { id: string; label: string }

function ParametresPage() {
  const queryClient = useQueryClient()
  const search = Route.useSearch()
  const campaignsQuery = useQuery(orpc.campaigns.list.queryOptions({ input: undefined }))

  const campaigns = campaignsQuery.data ?? []
  const selectedCampaign =
    (search.campaign ? campaigns.find((c) => c.id === search.campaign) : undefined) ??
    campaigns[0]
  const selectedId = selectedCampaign?.id ?? null

  const settingsQuery = useQuery({
    ...orpc.campaigns.getSettings.queryOptions({
      input: { campaignId: selectedId! },
    }),
    enabled: Boolean(selectedId),
  })

  const [agents, setAgents] = useState<AgentRow[]>([])
  const [whatsapp, setWhatsapp] = useState('')
  const [newLeadDeadlineHours, setNewLeadDeadlineHours] = useState('24')
  const [contactedLeadDeadlineHours, setContactedLeadDeadlineHours] = useState('72')

  useEffect(() => {
    if (!settingsQuery.data) return
    setAgents(
      settingsQuery.data.agents.length > 0
        ? settingsQuery.data.agents.map((a) => ({ id: a.id, label: a.label }))
        : [{ id: '', label: '' }],
    )
    setWhatsapp(settingsQuery.data.whatsappNumber ?? '')
    setNewLeadDeadlineHours(String(settingsQuery.data.newLeadDeadlineHours))
    setContactedLeadDeadlineHours(String(settingsQuery.data.contactedLeadDeadlineHours))
  }, [settingsQuery.data])

  const saveMutation = useMutation(
    orpc.campaigns.updateSettings.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.campaigns.list.key() })
        await queryClient.invalidateQueries({ queryKey: orpc.campaigns.getSettings.key() })
        await queryClient.invalidateQueries({ queryKey: orpc.leads.list.key() })
        await queryClient.invalidateQueries({ queryKey: orpc.leads.stats.key() })
        toast.success('Paramètres enregistrés')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Enregistrement impossible')
      },
    }),
  )

  function addAgent() {
    setAgents((rows) => [...rows, { id: '', label: '' }])
  }

  function removeAgent(index: number) {
    setAgents((rows) => rows.filter((_, i) => i !== index))
  }

  function updateAgentLabel(index: number, label: string) {
    setAgents((rows) =>
      rows.map((row, i) =>
        i === index ? { id: slugifyAgent(label) || row.id, label } : row,
      ),
    )
  }

  function handleSave() {
    if (!selectedId) return
    const cleaned = agents.filter((a) => a.label.trim())
    if (cleaned.length === 0) {
      toast.error('Ajoutez au moins un agent')
      return
    }
    if (whatsapp && !/^\d{8,15}$/.test(whatsapp)) {
      toast.error('WhatsApp: 8 à 15 chiffres, format international sans +')
      return
    }
    const newHours = Number.parseInt(newLeadDeadlineHours, 10)
    const contactedHours = Number.parseInt(contactedLeadDeadlineHours, 10)
    if (!Number.isFinite(newHours) || newHours < 1 || newHours > 720) {
      toast.error('Premier contact: saisissez un délai entre 1 et 720 heures')
      return
    }
    if (!Number.isFinite(contactedHours) || contactedHours < 1 || contactedHours > 720) {
      toast.error('Relance: saisissez un délai entre 1 et 720 heures')
      return
    }
    saveMutation.mutate({
      campaignId: selectedId,
      agents: cleaned.map((a) => ({
        id: slugifyAgent(a.label),
        label: a.label.trim(),
      })),
      whatsappNumber: whatsapp.trim() || null,
      newLeadDeadlineHours: newHours,
      contactedLeadDeadlineHours: contactedHours,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paramètres"
        description="Agents, délais de relance et WhatsApp de la campagne."
      />

      {settingsQuery.isLoading ? (
        <Panel>
          <PanelBody className="py-10 text-sm text-text-secondary">Chargement…</PanelBody>
        </Panel>
      ) : null}

      {settingsQuery.data ? (
        <Panel>
          <PanelHeader>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-everest-green">
              {settingsQuery.data.campaignName}
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Ces valeurs sont utilisées dans le pipeline leads, les assignations, les alertes «
              Délais dépassés » et les liens WhatsApp publics.
            </p>
          </PanelHeader>
          <PanelBody className="space-y-8">
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-night-80">Agents / conseillers</h3>
                <p className="mt-1 text-sm text-text-secondary">
                  Liste proposée lors de l&apos;assignation des leads dans le pipeline.
                </p>
              </div>
              <p id="agents-label" className="label">
                Nom complet
              </p>
              <ul className="-mt-2 space-y-2" aria-labelledby="agents-label">
                {agents.map((agent, index) => (
                  <li key={index} className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[min(100%,16rem)] flex-1">
                      <Input
                        id={`agent-${index}`}
                        aria-label={`Nom complet, agent ${index + 1}`}
                        value={agent.label}
                        onChange={(e) => updateAgentLabel(index, e.target.value)}
                        placeholder="Prénom Nom"
                      />
                    </div>
                    {agents.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-night-60 hover:text-destructive"
                        onClick={() => removeAgent(index)}
                        aria-label="Supprimer l'agent"
                      >
                        <Icon icon={Delete02Icon} size={15} />
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
              <Button type="button" variant="secondary" size="sm" onClick={addAgent}>
                <Icon icon={Add01Icon} size={15} />
                Ajouter un agent
              </Button>
            </section>

            <section className="space-y-4 border-t border-everest-green/[0.08] pt-7">
              <div>
                <h3 className="text-sm font-semibold text-night-80">Délais de relance</h3>
                <p className="mt-1 text-sm text-text-secondary">
                  Définit quand un lead apparaît comme « Délais dépassés » dans le pipeline. Les
                  heures sont comptées depuis la création (statut Nouveau) ou la dernière mise à
                  jour (statut Contacté).
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="new-deadline" className="text-xs text-everest-green/70">
                    Premier contact (Nouveau)
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="new-deadline"
                      inputMode="numeric"
                      value={newLeadDeadlineHours}
                      onChange={(e) => setNewLeadDeadlineHours(e.target.value.replace(/\D/g, ''))}
                      className="max-w-[6rem]"
                    />
                    <span className="text-sm text-text-secondary">heures</span>
                  </div>
                  <p className="text-xs text-text-secondary">
                    {leadAgingRules({
                      newLeadHours: Number(newLeadDeadlineHours) || 24,
                      contactedLeadHours: Number(contactedLeadDeadlineHours) || 72,
                    }).new.description}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contacted-deadline" className="text-xs text-everest-green/70">
                    Relance (Contacté)
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="contacted-deadline"
                      inputMode="numeric"
                      value={contactedLeadDeadlineHours}
                      onChange={(e) =>
                        setContactedLeadDeadlineHours(e.target.value.replace(/\D/g, ''))
                      }
                      className="max-w-[6rem]"
                    />
                    <span className="text-sm text-text-secondary">heures</span>
                  </div>
                  <p className="text-xs text-text-secondary">
                    {leadAgingRules({
                      newLeadHours: Number(newLeadDeadlineHours) || 24,
                      contactedLeadHours: Number(contactedLeadDeadlineHours) || 72,
                    }).contacted.description}
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t border-everest-green/[0.08] pt-7">
              <div>
                <h3 className="text-sm font-semibold text-night-80">WhatsApp Business</h3>
                <p className="mt-1 text-sm text-text-secondary">
                  Numéro affiché sur la landing et les formulaires (format international sans +,
                  ex. 2250700000000).
                </p>
              </div>
              <div className="max-w-md space-y-1.5">
                <Label htmlFor="whatsapp" className="text-xs text-everest-green/70">
                  Numéro
                </Label>
                <Input
                  id="whatsapp"
                  inputMode="numeric"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, ''))}
                  placeholder="2250700000000"
                />
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-3 border-t border-everest-green/[0.08] pt-6">
              <Button
                variant="everest"
                onClick={handleSave}
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
              {settingsQuery.data.updatedAt ? (
                <p className="text-xs text-text-secondary">
                  Dernière mise à jour:{' '}
                  {new Date(settingsQuery.data.updatedAt).toLocaleString('fr-FR')}
                </p>
              ) : null}
            </div>
          </PanelBody>
        </Panel>
      ) : null}

      {!campaignsQuery.isLoading && campaigns.length === 0 ? (
        <Panel>
          <PanelBody className="text-sm text-text-secondary">
            Aucune campagne configurée dans le registre applicatif.
          </PanelBody>
        </Panel>
      ) : null}
    </div>
  )
}
