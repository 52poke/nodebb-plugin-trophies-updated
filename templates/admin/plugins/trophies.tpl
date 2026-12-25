<div class="trophy-admin d-flex flex-column gap-4">
	<h1 class="h4">Trophies</h1>
	<form class="d-flex gap-2">
		<input class="form-control" name="name" placeholder="奖杯名称" required>
		<input class="form-control" name="description" placeholder="说明">
		<input class="form-control" name="image" placeholder="图片地址" required>
		<button class="btn btn-primary text-nowrap" value="create">创建奖杯</button>
	</form>
	<form class="d-flex flex-wrap gap-2 align-items-center">
		<select class="form-select w-auto" name="trophy" required>
			{{{ each trophies }}}<option value="{./trophyId}">{./trophyId} · {./name}</option>{{{ end }}}
		</select>
		<input class="form-control w-auto" name="user" placeholder="用户网址中的名称" required>
		<label><input type="checkbox" name="steal"> 从其他会员处收回</label>
		<button class="btn btn-primary" value="award">授予</button>
		<button class="btn btn-outline-danger" value="delete" formnovalidate>删除奖杯</button>
	</form>
	<table class="table">
		<thead><tr><th>时间</th><th>操作人 UID</th><th>操作</th><th>奖杯 ID</th><th>会员 UID</th></tr></thead>
		<tbody>
			{{{ each events }}}
			<tr><td class="timeago" title="{./when}">{./when}</td><td>{./fromUserId}</td><td>{./action}</td><td>{./trophyId}</td><td>{./toUserId}</td></tr>
			{{{ end }}}
		</tbody>
	</table>
</div>
