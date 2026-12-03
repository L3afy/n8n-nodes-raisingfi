import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, Icon, INodeProperties } from 'n8n-workflow'

export class RaisingFiApi implements ICredentialType {
  name = 'raisingFiApi'
  displayName = 'Raising.fi API'
  icon: Icon = { light: 'file:raisingfi.svg', dark: 'file:raisingfi.dark.svg' }
  documentationUrl = 'https://raising.fi/data-api'
  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      description: 'Create a key in Raising.fi under Settings, API Keys. The API is part of the Growth and Enterprise plans.',
    },
  ]
  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
  }
  // Free endpoint: checks the key without spending tokens.
  test: ICredentialTestRequest = { request: { baseURL: 'https://raising.fi', url: '/api/v1/me' } }
}
