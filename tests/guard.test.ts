import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import manifest from '@/app/manifest'

const root = process.cwd()

function read(path: string) {
  return readFileSync(join(root, path), 'utf8')
}

describe('browser guard, phone manifest, and connect modes', () => {
  it('publishes a phone manifest that opens the console kill switch', () => {
    const appManifest = manifest()
    expect(appManifest.name).toBe('AegisTrust')
    expect(appManifest.start_url).toBe('/console')
    expect(appManifest.display).toBe('standalone')
    expect(appManifest.icons?.map(icon => icon.src)).toEqual(['/icons/icon-192.png', '/icons/icon-512.png'])
    expect(existsSync(join(root, 'public/icons/icon-192.png'))).toBe(true)
    expect(existsSync(join(root, 'public/icons/icon-512.png'))).toBe(true)
    expect(JSON.stringify(appManifest)).not.toContain('—')
    expect(JSON.stringify(appManifest)).not.toContain('vercel.app')
  })

  it('ships a Manifest V3 extension and a loadable zip', () => {
    const extensionManifest = JSON.parse(read('extension/manifest.json')) as {
      manifest_version: number
      name: string
      background: { service_worker: string }
      content_scripts: { matches: string[]; js: string[] }[]
      host_permissions: string[]
    }
    expect(extensionManifest.manifest_version).toBe(3)
    expect(extensionManifest.name).toBe('AegisTrust Guard')
    expect(extensionManifest.background.service_worker).toBe('background.js')
    expect(extensionManifest.content_scripts[0].js).toEqual(['content.js'])
    expect(extensionManifest.content_scripts[0].matches).toEqual([
      'https://chatgpt.com/*',
      'https://chat.openai.com/*',
      'https://claude.ai/*',
      'https://gemini.google.com/*',
      'https://grok.com/*',
    ])
    expect(extensionManifest.host_permissions).toEqual([
      'https://aegistrust.digital/*',
      'https://chatgpt.com/*',
      'https://chat.openai.com/*',
      'https://claude.ai/*',
      'https://gemini.google.com/*',
      'https://grok.com/*',
    ])
    expect(extensionManifest).not.toHaveProperty('optional_host_permissions')

    const background = read('extension/background.js')
    const content = read('extension/content.js')
    const popup = read('extension/popup.html') + read('extension/popup.js')
    for (const source of [background, content, popup, read('extension/manifest.json')]) {
      expect(source).not.toContain('—')
      expect(source).not.toContain('vercel.app')
      expect(source).not.toContain('Ogunleye')
    }
    expect(background).toContain('https://aegistrust.digital')
    expect(background).toContain('/api/v1/gate')
    expect(background).toContain('/api/hard-stop')
    expect(content).not.toContain('innerHTML')
    expect(content).toContain('textContent')
    expect(content).toContain('Allow Once')
    expect(content).toContain('AegisTrust Hard Stop')
    expect(popup).toContain('Test connection')

    const zipPath = join(root, 'public/downloads/aegis-chrome-extension.zip')
    expect(existsSync(zipPath)).toBe(true)
    const listing = execFileSync('unzip', ['-l', zipPath], { encoding: 'utf8' })
    expect(listing).toContain('aegis-trust-guard/manifest.json')
    expect(listing).toContain('aegis-trust-guard/background.js')
    expect(listing).toContain('aegis-trust-guard/content.js')
    expect(listing).toContain('aegis-trust-guard/popup.html')
    const packed = execFileSync('unzip', ['-p', zipPath, 'aegis-trust-guard/manifest.json'], { encoding: 'utf8' })
    expect(JSON.parse(packed).name).toBe('AegisTrust Guard')
  })

  it('keeps everyday connect free of developer homework and leaves that setup in developer mode', () => {
    const connect = read('app/connect/ConnectKit.tsx')
    const everyday = connect.split('data-connect="everyday"')[1]?.split('</section>')[0] ?? ''
    const developers = connect.split('data-connect="developers"')[1] ?? ''
    expect(everyday).toContain('Download for Chrome, Edge, Brave & Arc')
    expect(everyday).toContain('One-Click Browser Protection for Chrome, Edge, Brave & Arc')
    expect(everyday).toContain('Works on Chrome, Microsoft Edge, Brave, Arc, Opera, and Vivaldi')
    expect(everyday).toContain('Phone Kill Switch')
    expect(everyday).toContain('/downloads/aegis-chrome-extension.zip')
    expect(everyday).not.toMatch(/Custom GPT|Copy Schema|Bearer|MCP|Zapier/)
    expect(connect).toContain('Custom GPT')
    expect(connect).toContain('Copy Schema')
    expect(connect).toContain('Bearer')
    expect(connect).toContain('MCP')
    expect(connect).toContain('Zapier')
    expect(developers).toContain('Manual assistant setup')
    expect(developers).toContain('Technical setup')
    expect(connect.indexOf('Custom GPT')).toBeLessThan(connect.indexOf('data-connect="everyday"'))
    expect(connect).toContain('Test My Connection Live')
    expect(connect).not.toContain('—')
    expect(connect).not.toContain('vercel.app')
    expect(connect).not.toContain('Ogunleye')
    expect(read('app/console/HardStopCard.tsx')).toContain('Works from your phone anywhere. Flipping this freezes every connected AI at home or work immediately.')
  })
})
