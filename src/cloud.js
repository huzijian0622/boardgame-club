import cloudbase from '@cloudbase/js-sdk'
import {createClient} from './web-session.js'

const app=cloudbase.init({env:__CLUB_ENV__,region:__CLUB_REGION__})
window.clubCloud=createClient(app)
