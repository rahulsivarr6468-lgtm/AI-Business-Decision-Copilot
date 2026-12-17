import sys

sys.path.append(r'c:\Users\RAHUL S\Documents\Project\backend')
from app.modules.copilot.fast_query import FastQueryEngine

q1 = "What is the approx profit for 08.10.26?"
res1 = FastQueryEngine.answer_query(q1)
print('--- TEST 1 ---')
print(res1['answer'].encode('utf-8'))

q2 = "What was the profit on 08.10.26?"
res2 = FastQueryEngine.answer_query(q2)
print('--- TEST 2 ---')
print(res2['answer'].encode('utf-8'))
