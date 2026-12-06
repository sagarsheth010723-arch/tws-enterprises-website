"""Collect only matching BLS observations. Run from the site root."""
import datetime as dt
import json
import re
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from urllib.request import urlopen

def fetch(url):
    with urlopen(url, timeout=25) as response:
        return response.read().decode('utf-8', errors='replace')

def series(code):
    raw = json.loads(fetch('https://api.bls.gov/publicAPI/v1/timeseries/data/' + code))
    entry = raw['Results']['series'][0]
    if raw['status'] != 'REQUEST_SUCCEEDED' or entry['seriesID'] != code:
        raise ValueError('Unexpected BLS response')
    return {(int(r['year']), int(r['period'][1:])): Decimal(r['value'])
            for r in entry['data'] if r['period'].startswith('M') and r['period'] != 'M13' and re.fullmatch(r'[0-9]+(?:[.][0-9]+)?', r['value'])}

def inflation(rows, year, month):
    change = (rows[year, month] / rows[year-1, month] - 1) * 100
    return float(change.quantize(Decimal('0.1'), rounding=ROUND_HALF_UP))

def revision(html):
    text = ' '.join(re.sub('<[^>]*>', ' ', html).split())
    if not re.search(r'(?i)December 8, 2026.{0,300}third quarter 2026, revised', text):
        raise ValueError('Waiting for the Q3 revised bulletin')
    def read(label):
        match = re.search(label + r' (increased|decreased|rose|fell|declined) (?:by )?([0-9]+[.][0-9]+) percent in the third quarter', text, re.I)
        if not match:
            raise ValueError('Unrecognized release wording')
        return float(match[2]) * (1 if match[1].lower() in ['increased','rose'] else -1)
    return [read('nonfarm business sector labor productivity'), read('unit labor costs in the nonfarm business sector')]

def update():
    now = dt.datetime.now(dt.timezone.utc)
    path = Path('results.json')
    results = json.loads(path.read_text())
    cpi = None
    for key, item in json.loads(Path('events.json').read_text()).items():
        if key in results or now < dt.datetime.fromisoformat(item['at']) or not item.get('auto'):
            continue
        try:
            if key == 'us-q3':
                actual = revision(fetch(item['source']))
                previous = item['previous']
            else:
                if cpi is None:
                    cpi = series('CUUR0000SA0')
                year, month = item['period']
                actual = [inflation(cpi, year, month)]
                try:
                    previous = [inflation(cpi, year if month>1 else year-1, month-1 or 12)]
                except KeyError:
                    previous = [None]
            results[key] = dict(actual=actual, previous=previous, checked=now.isoformat())
        except Exception as error:
            print('::warning::',key,str(error))
    path.write_text(json.dumps(results, indent=2, allow_nan=False)+'\n')

if __name__ == '__main__':
    update()
