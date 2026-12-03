import type { IDataObject, IHookFunctions, INodeType, INodeTypeDescription, IWebhookFunctions, IWebhookResponseData } from 'n8n-workflow'
import { NodeConnectionTypes } from 'n8n-workflow'
import { filterProperties, filtersToQuery } from '../RaisingFi/filters'

const BASE_URL = 'https://raising.fi'

/**
 * Raising.fi POSTs each new raise matching the filters to this workflow's webhook, within the
 * hour of it being added. 1 API token per raise delivered.
 */
export class RaisingFiTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Raising.fi Trigger',
    name: 'raisingFiTrigger',
    icon: { light: 'file:raisingfi.svg', dark: 'file:raisingfi.dark.svg' },
    group: ['trigger'],
    version: 1,
    subtitle: 'New funding round',
    description: 'Starts the workflow when a startup matching your filters announces a funding round',
    defaults: { name: 'Raising.fi Trigger' },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'raisingFiApi', required: true }],
    webhooks: [{ name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' }],
    properties: [
      {
        displayName: 'New raises that match these filters are sent within the hour. Each raise delivered uses 1 Raising.fi API token.',
        name: 'notice',
        type: 'notice',
        default: '',
      },
      ...filterProperties,
    ],
  }

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node')
        if (!data.hookId) return false
        const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'raisingFiApi', {
          url: `${BASE_URL}/api/v1/hooks`,
          json: true,
        })) as { hooks: Array<{ id: string }> }
        if (res.hooks.some((h) => h.id === data.hookId)) return true
        delete data.hookId
        return false
      },
      async create(this: IHookFunctions): Promise<boolean> {
        const url = this.getNodeWebhookUrl('default') as string
        const filters = filtersToQuery((name) => this.getNodeParameter(name, ''))
        const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'raisingFiApi', {
          method: 'POST',
          url: `${BASE_URL}/api/v1/hooks`,
          body: { url, filters, name: 'n8n' },
          json: true,
        })) as { id?: string }
        if (!res.id) return false
        this.getWorkflowStaticData('node').hookId = res.id
        return true
      },
      async delete(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node')
        if (data.hookId) {
          try {
            await this.helpers.httpRequestWithAuthentication.call(this, 'raisingFiApi', {
              method: 'DELETE',
              url: `${BASE_URL}/api/v1/hooks/${encodeURIComponent(String(data.hookId))}`,
              json: true,
            })
          } catch (error) {
            // Keep the hook id so n8n can retry the removal; surface why it failed.
            this.logger.warn(`Raising.fi: could not remove webhook subscription ${String(data.hookId)}: ${(error as Error).message}`)
            return false
          }
          delete data.hookId
        }
        return true
      },
    },
  }

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const body = this.getBodyData() as IDataObject
    return { workflowData: [this.helpers.returnJsonArray([body])] }
  }
}
