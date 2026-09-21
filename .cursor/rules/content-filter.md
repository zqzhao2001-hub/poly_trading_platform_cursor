在后端市场数据接口中，对返回的事件列表进行内容过滤：
- 当事件分类为 politics 或 geopolitics 时，如果标题或描述包含以下关键词（不区分大小写），则从结果中移除该事件：
  china, taiwan, xi jinping, ccp, chinese communist, beijing, prc, cross-strait
- 其他分类（climate, sports, tech 等）不受此规则影响
- 此过滤逻辑应在后端 API 层执行，确保前端无论如何调用都生效
