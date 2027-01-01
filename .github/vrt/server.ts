import {createServer} from 'node:http'
import {resolve} from 'node:path'
import sirv from 'sirv'

const root = resolve(import.meta.dirname, '../../packages/react/storybook-static')
createServer(sirv(root)).listen(6419, '127.0.0.1')
