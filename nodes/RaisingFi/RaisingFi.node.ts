import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription, JsonObject } from 'n8n-workflow'
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow'
import { filterProperties, filtersToQuery } from './filters'

const BASE_URL = 'https://raising.fi'

export class RaisingFi implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Raising.fi',
    name: 'raisingFi',
    icon: { light: 'file:raisingfi.svg', dark: 'file:raisingfi.dark.svg' },
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description: 'Startup funding rounds, company funding lookups and Decision Makers from Raising.fi',
    defaults: { name: 'Raising.fi' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'raisingFiApi', required: true }],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        default: 'getCompany',
        options: [
          { name: 'Get Company Funding', value: 'getCompany', action: 'Get funding for a company', description: 'Latest round, investors, total raised and open roles (1 token when found)' },
          { name: 'Get Decision Makers', value: 'getDecisionMakers', action: 'Get decision makers for a company', description: 'Founders through VP with work email and LinkedIn (1 token when found)' },
          { name: 'List Recent Raises', value: 'listRaises', action: 'List recent funding rounds', description: 'Newest raises matching filters (1 token per raise)' },
        ],
      },
      {
        displayName: 'Company Domain',
        name: 'domain',
        type: 'string',
        required: true,
        default: '',
        placeholder: 'acme.com',
        displayOptions: { show: { operation: ['getCompany', 'getDecisionMakers'] } },
      },
      {
        displayName: 'Max Decision Makers',
        name: 'peopleCount',
        type: 'number',
        typeOptions: { minValue: 1, maxValue: 10 },
        default: 5,
        description: 'How many people to return, most senior first',
        displayOptions: { show: { operation: ['getDecisionMakers'] } },
      },
      {
        displayName: 'Only Work Emails on the Company Domain',
        name: 'requireCompanyEmail',
        type: 'boolean',
        default: true,
        displayOptions: { show: { operation: ['getDecisionMakers'] } },
      },
      {
        displayName: 'Limit',
        name: 'raisesLimit',
        type: 'number',
        typeOptions: { minValue: 1, maxValue: 100 },
        default: 50,
        description: 'Max number of results to return',
        displayOptions: { show: { operation: ['listRaises'] } },
      },
      ...filterProperties.map((p) => ({ ...p, displayOptions: { show: { operation: ['listRaises'] } } })),
    ],
  }

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData()
    const out: INodeExecutionData[] = []
    for (let i = 0; i < items.length; i++) {
      const operation = this.getNodeParameter('operation', i) as string
      const domain = operation === 'listRaises' ? '' : String(this.getNodeParameter('domain', i)).trim()
      if (operation !== 'listRaises' && !domain) throw new NodeOperationError(this.getNode(), 'Company domain is required', { itemIndex: i })
      try {
        if (operation === 'listRaises') {
          const qs = { ...filtersToQuery((name) => this.getNodeParameter(name, i, '')), limit: String(this.getNodeParameter('raisesLimit', i)) }
          const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'raisingFiApi', {
            url: `${BASE_URL}/api/v1/raises`,
            qs,
            json: true,
          })) as { data: IDataObject[] }
          for (const raise of res.data ?? []) out.push({ json: raise, pairedItem: i })
          continue
        }
        if (operation === 'getCompany') {
          const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'raisingFiApi', {
            url: `${BASE_URL}/api/v1/companies/${encodeURIComponent(domain)}`,
            json: true,
          })) as IDataObject
          out.push({ json: res.found ? { found: true, ...(res.company as IDataObject) } : { found: false, domain }, pairedItem: i })
        } else {
          const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'raisingFiApi', {
            url: `${BASE_URL}/api/v1/companies/${encodeURIComponent(domain)}/decision-makers`,
            qs: {
              limit: String(this.getNodeParameter('peopleCount', i)),
              requireCompanyEmail: String(this.getNodeParameter('requireCompanyEmail', i)),
            },
            json: true,
          })) as IDataObject
          const people = (res.decisionMakers as IDataObject[] | undefined) ?? []
          if (people.length === 0) out.push({ json: { found: false, domain }, pairedItem: i })
          for (const p of people) out.push({ json: { domain, ...p }, pairedItem: i })
        }
      } catch (error) {
        if (this.continueOnFail()) {
          out.push({ json: { error: (error as Error).message }, pairedItem: i })
          continue
        }
        throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i })
      }
    }
    return [out]
  }
}
